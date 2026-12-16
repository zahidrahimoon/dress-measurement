/**
 * DressMeasure: uniform sizing station for garment factories, fully on the phone (no server).
 * Predict, try on, learn: height + weight (measured at the station) predict a size per garment item; the person
 * tries that size from the factory's sample set; the operator records the size kept; outcomes improve later
 * predictions. An optional two-photo check (off by default for women) can refine the prediction.
 * Screens: home -> order (cut plan, hit rate, exceptions, roster) -> badge scan / next person -> person form
 * -> [optional: auto-capture camera -> photo review] -> try-on -> next person.
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator, BackHandler, Image, InteractionManager, Linking, Pressable, ScrollView, Share,
  StatusBar, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {Camera, useCameraDevice, useCameraFormat, useCameraPermission, useCodeScanner} from 'react-native-vision-camera';
import {accelerometer, setUpdateIntervalForType, SensorTypes} from 'react-native-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {keepLocalCopy, pick, types} from '@react-native-documents/picker';
import {loadModels, readPhoto} from './src/measure/device';
import {measurePhotos, RunResult} from './src/measure/run';
import {CHARTS, poseCheck, Sex} from './src/measure/pipeline';
import {bodyFromHW, Method, Outcome, Prediction, predictSizes, stepSize} from './src/measure/predict';
import {quickPose} from './src/measure/perception';
import {cutPlanCsv, exceptions, exceptionsCsv, exportCsv, ItemSize, learningCsv, Order, Person, Store, summary, tailorCards, title, sizeNames} from './src/measure/store';

const TEAL = '#0b5563';
const TAPE = '#ffd23f';
const RED = '#d6453d';
const LEVEL_TOL = 3;
const store = new Store(AsyncStorage);
/** Size charts for this person: the order's garment items, or every chart for quick sizing. */
const chartsFor = async (target: Target) => {
  const items = target ? (await store.getOrder(target.orderId)).items : CHARTS.map(c => c.name);
  return CHARTS.filter(c => items.includes(c.name));
};

const NAMES: Record<string, string> = {
  height: 'Height', kameez_length: 'Kameez length', shoulder: 'Shoulder (teera)', sleeve: 'Sleeve (baanh)',
  chest: 'Chest (chhaati)', waist: 'Waist (kamar)', hip: 'Hip', neck: 'Neck (gala)', armhole: 'Armhole (baghal)',
  bicep: 'Bicep (baazu)', wrist: 'Wrist', shalwar_length: 'Shalwar length', inseam: 'Inseam', thigh: 'Thigh (patt)',
  ankle: 'Ankle', kameez_to_hip: 'Kameez to hip', kameez_to_knee: 'Kameez to knee', kameez_to_ankle: 'Kameez to ankle',
  cuff: 'Cuff', paincha: 'Paincha',
};

type Form = {height: string; measured: boolean; sex: Sex; weight: string; photo: boolean; consent: boolean};
type Target = {orderId: number; person: Person} | null;
type Screen =
  | {name: 'home'}
  | {name: 'order'; orderId: number}
  | {name: 'scan'; orderId: number}
  | {name: 'form'; target: Target}
  | {name: 'camera'; target: Target; which: 'front' | 'side'}
  | {name: 'review'; target: Target}
  | {name: 'tryon'; target: Target; method: Method; preds: Prediction[]; run?: RunResult};

// ---------- small UI pieces ----------
function Btn({title, onPress, kind = 'solid', disabled}: {title: string; onPress: () => void; kind?: 'solid' | 'ghost' | 'warn'; disabled?: boolean}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={[s.btn, kind === 'ghost' && s.btnGhost, kind === 'warn' && s.btnWarn, disabled && s.off]}>
      <Text style={[s.btnText, kind === 'ghost' && {color: TEAL}, kind === 'warn' && {color: '#14191b'}]}>{title}</Text>
    </Pressable>
  );
}
function Choice<T extends string>({value, options, onChange, labels}: {value: T; options: T[]; onChange: (v: T) => void; labels?: Record<string, string>}) {
  return (
    <View style={s.choices}>
      {options.map(o => (
        <Pressable key={o} onPress={() => onChange(o)} style={[s.choice, value === o && s.choiceOn]}>
          <Text style={[s.choiceText, value === o && s.choiceTextOn]}>{labels?.[o] || o}</Text>
        </Pressable>
      ))}
    </View>
  );
}
const Label = ({children}: {children: React.ReactNode}) => <Text style={s.label}>{children}</Text>;

/** Phone tilt from gravity: pitch = leaning forward/back, roll = sideways (portrait upright = 0, 0). */
function useLevel() {
  const [t, setT] = useState({pitch: 99, roll: 99});
  useEffect(() => {
    setUpdateIntervalForType(SensorTypes.accelerometer, 100);
    const sub = accelerometer.subscribe(({x, y, z}) => {
      const deg = (r: number) => (r * 180) / Math.PI;
      setT({pitch: deg(Math.atan2(z, y)), roll: deg(Math.atan2(x, y))});
    });
    return () => sub.unsubscribe();
  }, []);
  return t;
}

async function pickFile(kind: 'image' | 'csv'): Promise<string | null> {
  const [f] = await pick({type: kind === 'image' ? [types.images] : [types.csv, types.plainText]});
  const [copy] = await keepLocalCopy({files: [{uri: f.uri, fileName: f.name ?? (kind === 'image' ? 'photo.jpg' : 'roster.csv')}], destination: 'cachesDirectory'});
  return copy.status === 'success' ? copy.localUri : null;
}

async function saveToDownloads(name: string, text: string, mime: string): Promise<string> {
  const tmp = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${name}`;
  await ReactNativeBlobUtil.fs.writeFile(tmp, text, 'utf8');
  await ReactNativeBlobUtil.MediaCollection.copyToMediaStore({name, parentFolder: 'DressMeasure', mimeType: mime}, 'Download', tmp);
  return `Downloads/DressMeasure/${name}`;
}

/** Delete a photo file this app created (camera shot or picked copy). Photos are never kept. */
function discard(uri: string) {
  if (!uri) return;
  const p = uri.replace(/^file:\/\//, '');
  const d = ReactNativeBlobUtil.fs.dirs;
  if ([d.CacheDir, d.DocumentDir].some(dir => dir && p.startsWith(dir)) || p.includes('/cache/')) {
    ReactNativeBlobUtil.fs.unlink(p).catch(() => undefined);
  }
}

// ---------- screens ----------
function Home({go}: {go: (sc: Screen) => void}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [client, setClient] = useState('');
  const [prog, setProg] = useState('');
  const [items, setItems] = useState<string[]>([CHARTS[0].name]);
  const load = useCallback(() => { store.all().then(setOrders); }, []);
  useEffect(load, [load]);
  const toggle = (c: string) => setItems(items.includes(c) ? items.filter(x => x !== c) : [...items, c]);
  const ok = client.trim() && prog.trim() && items.length > 0;
  const create = async () => {
    if (!ok) return;
    const id = await store.createOrder(client.trim(), prog.trim(), CHARTS.map(c => c.name).filter(c => items.includes(c)));
    setClient(''); setProg('');
    go({name: 'order', orderId: id});
  };
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Text style={s.h1}>Orders</Text>
      <Text style={s.help}>Station kit: a scale, a height chart on the wall, and the factory's sample sizes for try-on. Everything stays on this phone.</Text>
      {orders.map(o => {
        const m = o.people.filter(p => p.status === 'measured').length;
        return (
          <Pressable key={o.id} style={s.card} onPress={() => go({name: 'order', orderId: o.id})}>
            <Text style={s.bold}>{o.client} · {o.title}</Text>
            <Text style={s.small}>{m} of {o.people.length} measured · {o.items.map(title).join(' + ')}</Text>
          </Pressable>
        );
      })}
      {!orders.length && <Text style={s.small}>No orders yet. Create one below, or use quick sizing.</Text>}
      <View style={s.card}>
        <Text style={s.bold}>New order</Text>
        <Label>Client</Label>
        <TextInput style={s.input} value={client} onChangeText={setClient} placeholder="ABC Bank" />
        <Label>Programme</Label>
        <TextInput style={s.input} value={prog} onChangeText={setProg} placeholder="Staff uniforms 2027" />
        <Label>Garment items in the kit (each has its own size chart)</Label>
        <View style={s.choices}>
          {CHARTS.map(c => (
            <Pressable key={c.name} onPress={() => toggle(c.name)} style={[s.choice, items.includes(c.name) && s.choiceOn]}>
              <Text style={[s.choiceText, items.includes(c.name) && s.choiceTextOn]}>{title(c.name)}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.small}>Example charts. Load the contract's own size charts before a real order.</Text>
        <Btn title="Create order" onPress={create} disabled={!ok} />
      </View>
      <Btn title="Quick sizing (no order)" kind="ghost" onPress={() => go({name: 'form', target: null})} />
    </ScrollView>
  );
}

const SPARE = ['0', '2', '3', '5'] as const;

function OrderScreen({orderId, go}: {orderId: number; go: (sc: Screen) => void}) {
  const [o, setO] = useState<Order | null>(null);
  const [q, setQ] = useState('');
  const [show, setShow] = useState<'pending' | 'measured' | 'all'>('pending');
  const [spare, setSpare] = useState<(typeof SPARE)[number]>('3');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [dept, setDept] = useState('');
  const [msg, setMsg] = useState('');
  const load = useCallback(() => { store.getOrder(orderId).then(setO); }, [orderId]);
  useEffect(load, [load]);
  if (!o) return <ActivityIndicator style={{marginTop: 40}} color={TEAL} />;
  const sp = Number(spare);
  const sm = summary(o, sp);
  const ex = exceptions(o);
  const people = o.people.filter(p => (show === 'all' || p.status === show) &&
    `${p.code} ${p.name} ${p.dept || ''}`.toLowerCase().includes(q.toLowerCase()));
  const pending = o.people.find(p => p.status === 'pending');
  const safe = (t: string) => t.replace(/[^A-Za-z0-9]+/g, '_');
  const base = `${safe(o.client)}_${safe(o.title)}`;
  const run = async (f: () => Promise<string | void>) => { try { const r = await f(); if (r) setMsg(r); } catch (e: any) { setMsg(String(e.message || e)); } };
  const share = (t: string, text: string) => run(async () => { await Share.share({title: t, message: text}); });
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Pressable onPress={() => go({name: 'home'})}><Text style={s.link}>‹ Orders</Text></Pressable>
      <Text style={s.h1}>{o.client}</Text>
      <Text style={s.small}>{o.title} · {o.items.map(title).join(' + ')}</Text>
      <View style={s.stats}>
        {[[sm.people, 'people'], [sm.measured, 'measured'], [sm.pending, 'pending'], [sm.exceptions, 'exceptions']].map(([v, l]) => (
          <View key={String(l)}><Text style={[s.statNum, l === 'exceptions' && v ? {color: RED} : null]}>{v}</Text><Text style={s.small}>{l}</Text></View>
        ))}
      </View>
      <View style={s.row}>
        <View style={s.flex}><Btn title="Scan badge" onPress={() => go({name: 'scan', orderId})} /></View>
        <View style={s.flex}><Btn title="Next pending" kind="ghost" disabled={!pending} onPress={() => pending && go({name: 'form', target: {orderId, person: pending}})} /></View>
      </View>

      <Text style={[s.h2, {marginTop: 20}]}>Cut plan</Text>
      <Label>Spare for exchanges and defects</Label>
      <Choice value={spare} options={[...SPARE]} onChange={setSpare} labels={{0: '0%', 2: '2%', 3: '3%', 5: '5%'}} />
      {sm.items.map(it => {
        const names = sizeNames(it.item).filter(z => it.by_size[z]);
        const mx = Math.max(1, ...Object.values(it.by_size));
        const total = Object.values(it.to_make).reduce((a, b) => a + b, 0);
        return (
          <View key={it.item} style={s.card}>
            <Text style={s.bold}>{it.title}</Text>
            {names.map(z => (
              <View key={z} style={s.barRow}>
                <Text style={s.barLabel}>{z}</Text>
                <View style={s.barTrack}><View style={[s.barFill, {width: `${(it.by_size[z] / mx) * 100}%`}, z === 'special' && {backgroundColor: RED}]} /></View>
                <Text style={s.barNum}>{it.by_size[z]}</Text>
                <Text style={[s.barNum, {width: 48, fontWeight: '700'}]}>{z === 'special' ? 'MTM' : it.to_make[z]}</Text>
              </View>
            ))}
            {names.length ? <Text style={s.small}>Right column: to make incl. {sp}% spare. Total {total}{it.special ? ` + ${it.special} made to measure` : ''}.</Text>
              : <Text style={s.small}>No one sized yet.</Text>}
            {it.tried > 0 && <Text style={s.small}>Predicted size kept at first try: {it.kept_first} of {it.tried} ({Math.round((100 * it.kept_first) / it.tried)}%)</Text>}
            {Object.entries(it.by_dept).map(([d, c]) => (
              <Text key={d} style={s.small}>{d}: {sizeNames(it.item).filter(z => c[z]).map(z => `${z} ${c[z]}`).join(' · ')}</Text>
            ))}
          </View>
        );
      })}

      {ex.length > 0 && (
        <>
          <Text style={[s.h2, {marginTop: 20}]}>Exceptions ({ex.length})</Text>
          {ex.slice(0, 20).map(e => (
            <Pressable key={e.person.id} style={s.mRow} onPress={() => go({name: 'form', target: {orderId, person: e.person}})}>
              <View style={s.flex}>
                <Text style={s.mName}>{e.person.code} · {e.person.name}</Text>
                {e.reasons.map((r, i) => <Text key={i} style={s.small}>{r}</Text>)}
              </View>
            </Pressable>
          ))}
          {ex.length > 20 && <Text style={s.small}>…and {ex.length - 20} more in the exceptions file.</Text>}
        </>
      )}

      <Text style={[s.h2, {marginTop: 20}]}>Files for the factory</Text>
      <View style={s.row}>
        <View style={s.flex}><Btn title="Cut plan" onPress={() => share('Cut plan', cutPlanCsv(o, sp))} /></View>
        <View style={s.flex}><Btn title="Size list" onPress={() => share('Size list', exportCsv(o))} /></View>
      </View>
      <Btn title="Exceptions list" kind="ghost" onPress={() => share('Exceptions', exceptionsCsv(o))} />
      <Btn title="Save all to Downloads" kind="ghost" onPress={() => run(async () => {
        const a = await saveToDownloads(`${base}_cut_plan.csv`, cutPlanCsv(o, sp), 'text/csv');
        await saveToDownloads(`${base}_size_list.csv`, exportCsv(o), 'text/csv');
        await saveToDownloads(`${base}_exceptions.csv`, exceptionsCsv(o), 'text/csv');
        return `Saved cut plan, size list and exceptions to ${a.replace(/[^/]+$/, '')}`;
      })} />
      <Btn title="Learning data (all try-ons on this phone)" kind="ghost" onPress={() => run(async () => { await Share.share({title: 'Try-on outcomes', message: learningCsv(await store.outcomes())}); })} />
      <Pressable onPress={() => share('Tailor cards', tailorCards(o))}><Text style={[s.link, {fontSize: 14}]}>Tailor cards (optional, for made-to-measure)</Text></Pressable>
      {msg ? <Text style={s.small}>{msg}</Text> : null}

      <Text style={[s.h2, {marginTop: 20}]}>Roster</Text>
      <TextInput style={s.input} value={q} onChangeText={setQ} placeholder="Search code, name or department" />
      <Choice value={show} options={['pending', 'measured', 'all']} onChange={setShow} />
      {people.map(p => (
        <Pressable key={p.id} style={s.mRow} onPress={() => go({name: 'form', target: {orderId, person: p}})}>
          <View style={s.flex}>
            <Text style={s.mName}>{p.code} · {p.name}</Text>
            <Text style={s.small}>{p.dept || ''}{p.checks?.length ? ' · check: ' + p.checks.join(', ') : ''}</Text>
          </View>
          <Text style={[s.sizeList, Object.values(p.sizes || {}).some(z => z.size === 'special') && {color: RED}]}>
            {p.sizes ? o.items.map(i => p.sizes?.[i]?.size || '—').join(' / ') : '—'}
          </Text>
        </Pressable>
      ))}
      {!people.length && <Text style={s.small}>No one here.</Text>}
      <View style={s.card}>
        <Text style={s.bold}>Add people</Text>
        <Btn title="Import roster CSV" kind="ghost" onPress={() => run(async () => {
          const f = await pickFile('csv');
          if (!f) return 'Could not read the file';
          const n = await store.importRoster(orderId, await ReactNativeBlobUtil.fs.readFile(f.replace(/^file:\/\//, ''), 'utf8'));
          load();
          return `${n} people imported`;
        })} />
        <Text style={s.small}>CSV columns: code, name, dept, sex, height_cm, weight_kg. The code is what the badge QR or barcode holds.</Text>
        <Label>Code</Label><TextInput style={s.input} value={code} onChangeText={setCode} />
        <Label>Name</Label><TextInput style={s.input} value={name} onChangeText={setName} />
        <Label>Department</Label><TextInput style={s.input} value={dept} onChangeText={setDept} />
        <Btn title="Add person" kind="ghost" disabled={!name.trim()} onPress={() => run(async () => {
          await store.addPerson(orderId, code.trim() || String(Date.now()).slice(-6), name.trim(), dept.trim());
          setCode(''); setName(''); setDept(''); load();
        })} />
      </View>
      <Btn title="Delete this order" kind="ghost" onPress={() => run(async () => { await store.deleteOrder(orderId); go({name: 'home'}); })} />
    </ScrollView>
  );
}

/** Badge scan: QR or barcode holding the employee code from the roster. */
function ScanScreen({orderId, go}: {orderId: number; go: (sc: Screen) => void}) {
  const {hasPermission, requestPermission} = useCameraPermission();
  const device = useCameraDevice('back');
  const [msg, setMsg] = useState('Point the camera at the badge QR code or barcode');
  const busy = useRef(false);
  const scanner = useCodeScanner({
    codeTypes: ['qr', 'code-128', 'code-39', 'ean-13', 'data-matrix'],
    onCodeScanned: codes => {
      const v = codes[0]?.value;
      if (!v || busy.current) return;
      busy.current = true;
      store.findByCode(orderId, v).then(p => {
        if (p) go({name: 'form', target: {orderId, person: p}});
        else { setMsg(`Code "${v}" is not in this order's roster`); setTimeout(() => { busy.current = false; }, 1500); }
      });
    },
  });
  useEffect(() => { if (!hasPermission) requestPermission(); }, [hasPermission, requestPermission]);
  if (!hasPermission) return <Text style={[s.text, s.pad]}>Camera permission is needed.</Text>;
  if (!device) return <Text style={[s.text, s.pad]}>No back camera found.</Text>;
  return (
    <View style={s.fill}>
      <Camera style={s.fill} device={device} isActive codeScanner={scanner} />
      <View style={s.overlay} pointerEvents="box-none">
        <Text style={s.camTitle}>Scan badge</Text>
        <View style={s.scanBox} pointerEvents="none" />
        <View style={[s.levelBox, {backgroundColor: 'rgba(0,0,0,.6)'}]}><Text style={s.levelText}>{msg}</Text></View>
        <Btn title="Back to order" kind="ghost" onPress={() => go({name: 'order', orderId})} />
      </View>
    </View>
  );
}

function FormScreen({target, form, setForm, go, onPredict, onFiles, err}: {target: Target; form: Form; setForm: (f: Form) => void;
  go: (sc: Screen) => void; onPredict: () => void; onFiles: () => void; err: string}) {
  const h = Number(form.height), w = Number(form.weight);
  const ok = h > 100 && h < 230 && w > 25 && w < 250;
  const photoOk = ok && form.consent;
  const done = target?.person.sizes ? Object.entries(target.person.sizes).map(([i, z]) => `${title(i)} ${z.size}`).join(', ') : '';
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Pressable onPress={() => go(target ? {name: 'order', orderId: target.orderId} : {name: 'home'})}><Text style={s.link}>‹ Back</Text></Pressable>
      <Text style={s.h1}>{target ? `${target.person.code} · ${target.person.name}` : 'Quick sizing'}</Text>
      {target?.person.dept ? <Text style={s.small}>{target.person.dept}</Text> : null}
      {target?.person.status === 'measured' && <Text style={s.small}>Already sized ({done}). Saving again replaces it.</Text>}
      <Label>Sex</Label>
      <Choice value={form.sex} options={['male', 'female']} onChange={v => setForm({...form, sex: v, photo: v === 'male' ? form.photo : false})} />
      <Label>Height (cm), from the wall chart</Label>
      <TextInput style={s.input} value={form.height} keyboardType="decimal-pad" onChangeText={v => setForm({...form, height: v})} />
      <Label>Weight (kg), from the scale</Label>
      <TextInput style={s.input} value={form.weight} keyboardType="decimal-pad" onChangeText={v => setForm({...form, weight: v})} />
      <View style={s.row}><Switch value={form.measured} onValueChange={v => setForm({...form, measured: v})} /><Text style={[s.text, s.flex]}>Measured at the station (not just told)</Text></View>
      {err ? <Text style={s.err}>{err}</Text> : null}
      <Btn title="Predict sizes" disabled={!ok} onPress={onPredict} />
      <Text style={s.help}>The app predicts a size for each garment from height and weight. The person then tries that size from the sample set, and you record the size they keep.</Text>

      <View style={s.card}>
        <View style={s.row}>
          <Switch value={form.photo} onValueChange={v => setForm({...form, photo: v})} />
          <Text style={[s.bold, s.flex]}>Photo check (optional)</Text>
        </View>
        <Text style={s.small}>Two photos can refine the prediction for unusual body shapes. Proof of concept: not yet shown to beat height and weight.
          {form.sex === 'female' ? ' For women only with a female operator in a screened area.' : ''}</Text>
        {form.photo && (
          <>
            <View style={s.row}>
              <Switch value={form.consent} onValueChange={v => setForm({...form, consent: v})} />
              <Text style={[s.text, s.flex]}>Person agreed to two photos. Photos are deleted after sizing; only numbers are kept. They can say no and still be sized.</Text>
            </View>
            <Text style={s.small}>Tripod at hip height (about 1 m), person 2.2 m away on the floor marks, plain wall. Jacket, dupatta or shawl off; loose kameez belted. The camera takes each photo by itself.</Text>
            <Btn title="Start camera" disabled={!photoOk} onPress={() => go({name: 'camera', target, which: 'front'})} />
            <Btn title="Use photos from files (front, then side)" kind="ghost" disabled={!photoOk} onPress={onFiles} />
          </>
        )}
      </View>
    </ScrollView>
  );
}

const CHECK_EVERY_MS = 400;
const MANUAL_AFTER_MS = 20000;

/** Auto-capture: a quick pose check runs on preview snapshots; the photo is taken once the pose has been right
 * on two checks in a row (about one second held still). A manual button appears after 20 s or if checking fails. */
function CameraScreen({which, onPhoto, onBack}: {which: 'front' | 'side'; onPhoto: (uri: string) => void; onBack: () => void}) {
  const {hasPermission, requestPermission} = useCameraPermission();
  const device = useCameraDevice('back');
  const format = useCameraFormat(device, [{photoResolution: {width: 1920, height: 1080}}]);
  const cam = useRef<Camera>(null);
  const {pitch, roll} = useLevel();
  const level = Math.abs(pitch) < LEVEL_TOL && Math.abs(roll) < LEVEL_TOL;
  const levelRef = useRef(level);
  levelRef.current = level;
  const [tips, setTips] = useState<string[]>(['Starting pose check…']);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const taken = useRef(false);
  const shoot = useCallback(async () => {
    if (!cam.current || taken.current) return;
    taken.current = true;
    setBusy(true);
    try { onPhoto('file://' + (await cam.current.takePhoto()).path); }
    catch (e: any) { taken.current = false; setBusy(false); setManual(true); setTips([String(e?.message || e)]); }
  }, [onPhoto]);
  useEffect(() => { if (!hasPermission) requestPermission(); }, [hasPermission, requestPermission]);
  useEffect(() => {
    if (!hasPermission) return;
    let alive = true, good = 0;
    const timer = setTimeout(() => setManual(true), MANUAL_AFTER_MS);
    (async () => {
      try {
        const models = await loadModels();
        while (alive && !taken.current) {
          await new Promise(r => setTimeout(r, CHECK_EVERY_MS));
          if (!alive || !cam.current) continue;
          const snap = await cam.current.takeSnapshot({quality: 60});
          const rgb = await readPhoto('file://' + snap.path, 256);
          ReactNativeBlobUtil.fs.unlink(snap.path).catch(() => undefined);
          const {kp, vis} = await quickPose(rgb, models);
          const t = poseCheck(kp, vis, rgb.w, rgb.h, which);
          if (!levelRef.current) t.unshift('Hold the phone upright and level');
          if (!alive) break;
          setTips(t);
          good = t.length ? 0 : good + 1;
          if (good >= 2) { await shoot(); break; }
        }
      } catch (e: any) {
        if (alive) { setManual(true); setTips([`Pose check not available (${String(e?.message || e)}). Capture by hand.`]); }
      }
    })();
    return () => { alive = false; clearTimeout(timer); };
  }, [hasPermission, which, shoot]);
  if (!hasPermission) return <Text style={[s.text, s.pad]}>Camera permission is needed.</Text>;
  if (!device) return <Text style={[s.text, s.pad]}>No back camera found.</Text>;
  const ready = tips.length === 0;
  return (
    <View style={s.fill}>
      <Camera ref={cam} style={s.fill} device={device} format={format} isActive photo />
      <View style={s.overlay} pointerEvents="box-none">
        <Text style={s.camTitle}>{which === 'front' ? '1 of 2 · Front' : '2 of 2 · Side'}</Text>
        <Text style={s.camHint}>{which === 'front' ? 'Face the camera, arms 20–45° out, feet apart' : 'Turn 90° to the side, arms relaxed, feet together'}</Text>
        <View style={[s.guide, ready && {borderColor: '#1f8a5b', borderStyle: 'solid'}]} pointerEvents="none" />
        <View style={[s.tipBox, {backgroundColor: busy || ready ? '#1f8a5b' : 'rgba(0,0,0,.65)'}]}>
          {busy ? <Text style={s.tipText}>Taking photo…</Text> : ready ? <Text style={s.tipText}>Hold still…</Text>
            : tips.map((t, i) => <Text key={i} style={s.tipText}>{t}</Text>)}
        </View>
        <View style={s.row}>
          <View style={s.flex}><Btn title="Back" kind="ghost" onPress={onBack} /></View>
          {manual && <View style={s.flex}><Btn title="Capture by hand" kind="warn" disabled={busy} onPress={shoot} /></View>}
        </View>
      </View>
    </View>
  );
}

function Review({front, side, busy, err, retake, onMeasure, onRetake}: {front: string; side: string; busy: string; err: string;
  retake: string[]; onMeasure: (force: boolean) => void; onRetake: () => void}) {
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Text style={s.h1}>Check the photos</Text>
      <View style={s.row}>
        <Image source={{uri: front}} style={s.thumb} resizeMode="contain" />
        <Image source={{uri: side}} style={s.thumb} resizeMode="contain" />
      </View>
      {err ? <Text style={s.err}>{err}</Text> : null}
      {retake.length > 0 && (
        <View style={s.warn}>
          <Text style={[s.warnText, {fontWeight: '700'}]}>Retake needed</Text>
          {retake.map((r, i) => <Text key={i} style={s.warnText}>• {r}</Text>)}
        </View>
      )}
      {busy ? (
        <View style={s.card}><ActivityIndicator size="large" color={TEAL} /><Text style={[s.text, {textAlign: 'center', marginTop: 8}]}>{busy}</Text></View>
      ) : retake.length > 0 ? (
        <>
          <Btn title="Retake photos" onPress={onRetake} />
          <Btn title="Save anyway (marked for tape check)" kind="ghost" onPress={() => onMeasure(true)} />
        </>
      ) : (
        <>
          <Btn title="Measure on this phone" onPress={() => onMeasure(false)} />
          <Btn title="Retake photos" kind="ghost" onPress={onRetake} />
        </>
      )}
    </ScrollView>
  );
}

function Overlay({uri, r}: {uri: string; r: RunResult}) {
  const [w, setW] = useState(0);
  const k = w / r.front.w;
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{marginTop: 12}}>
      {w > 0 && (
        <View style={{width: w, height: r.front.h * k}}>
          <Image source={{uri}} style={{width: w, height: r.front.h * k}} />
          {Object.entries(r.lines).map(([name, [y, l, rt]]) => (
            <View key={name} style={[s.mline, {top: y * k - 1.5, left: l * k, width: Math.max(2, (rt - l) * k)}]}>
              <Text style={s.mlineText}>{name}</Text>
            </View>
          ))}
          {[11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].map(i => (
            <View key={i} style={[s.dot, {left: r.front.kp[i][0] * k - 4, top: r.front.kp[i][1] * k - 4}]} />
          ))}
        </View>
      )}
    </View>
  );
}

type TryState = {size: string; outcome: 'pending' | 'kept' | 'special'; tries: number};

function TryOn({sc, onSave, onDone, front}: {sc: Extract<Screen, {name: 'tryon'}>; front: string;
  onSave: (st: Record<string, TryState>, tried: boolean) => Promise<void>; onDone: () => void}) {
  const [st, setSt] = useState<Record<string, TryState>>(() => Object.fromEntries(sc.preds.map(p => [p.chart, {size: p.size === 'special' ? p.nearest : p.size, outcome: p.special ? 'special' : 'pending', tries: 1}])));
  const [saving, setSaving] = useState(false);
  const [details, setDetails] = useState(false);
  const all = sc.preds.every(p => st[p.chart].outcome !== 'pending');
  const set = (chart: string, v: Partial<TryState>) => setSt({...st, [chart]: {...st[chart], ...v}});
  const chartOf = (n: string) => CHARTS.find(c => c.name === n)!;
  const save = async (tried: boolean) => { setSaving(true); try { await onSave(st, tried); } finally { setSaving(false); } };
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Text style={s.h1}>{sc.target ? `${sc.target.person.code} · ${sc.target.person.name}` : 'Sizes to try'}</Text>
      <Text style={s.small}>Predicted from {sc.method === 'photo' ? 'photos + height and weight' : 'height and weight'}. Give the person this size from the sample set.</Text>
      {sc.preds.map(p => {
        const t = st[p.chart];
        const up = stepSize(chartOf(p.chart), t.size, 1), down = stepSize(chartOf(p.chart), t.size, -1);
        return (
          <View key={p.chart} style={[s.card, t.outcome === 'kept' && s.cardOk]}>
            <Text style={s.small}>{title(p.chart)}</Text>
            <Text style={[s.sizeBig, t.outcome === 'special' && {color: RED}]}>{t.outcome === 'special' ? 'special' : t.size}</Text>
            <Text style={s.small}>
              {t.outcome === 'kept' ? (t.size === p.size ? 'Fits: predicted size kept' : `Fits after ${t.tries} tries (predicted ${p.size})`)
                : t.outcome === 'special' ? `Outside the chart: make to measure (nearest ${p.nearest})`
                : p.second ? `Try ${t.size}. If it does not fit, ${p.second} is next most likely.` : `Try ${t.size}.`}
              {p.learned_from ? ` Learned from ${p.learned_from} try-ons (${p.offset_cm > 0 ? '+' : ''}${p.offset_cm} cm).` : ''}
            </Text>
            {t.outcome === 'pending' ? (
              <View style={s.row}>
                <View style={s.flex}><Btn title={`− ${down || ''}`} kind="ghost" disabled={!down} onPress={() => down && set(p.chart, {size: down, tries: t.tries + 1})} /></View>
                <View style={[s.flex, {flex: 1.3}]}><Btn title="Fits ✓" onPress={() => set(p.chart, {outcome: 'kept'})} /></View>
                <View style={s.flex}><Btn title={`${up || ''} +`} kind="ghost" disabled={!up} onPress={() => up && set(p.chart, {size: up, tries: t.tries + 1})} /></View>
              </View>
            ) : (
              <Pressable onPress={() => set(p.chart, {outcome: 'pending'})}><Text style={s.link}>Change</Text></Pressable>
            )}
            {t.outcome === 'pending' && <Pressable onPress={() => set(p.chart, {outcome: 'special'})}><Text style={[s.link, {fontSize: 14}]}>None fits: make to measure</Text></Pressable>}
          </View>
        );
      })}
      {sc.run && sc.run.notes.length > 0 && <View style={s.warn}>{sc.run.notes.map((n, i) => <Text key={i} style={s.warnText}>• {n}</Text>)}</View>}
      {sc.target ? (
        <>
          <Btn title={saving ? 'Saving…' : 'Save and next person'} disabled={!all || saving} onPress={() => save(true)} />
          <Btn title="Save without try-on (sample not available)" kind="ghost" disabled={saving} onPress={() => save(false)} />
          <Btn title="Back to order" kind="ghost" onPress={onDone} />
        </>
      ) : (
        <Btn title="Done" onPress={onDone} />
      )}
      {sc.run && (
        <>
          <Pressable onPress={() => setDetails(!details)}><Text style={[s.link, {marginTop: 16}]}>{details ? 'Hide' : 'Show'} photo measurements</Text></Pressable>
          {details && (
            <>
              {Object.entries(sc.run.measurements).filter(([k]) => !k.startsWith('kameez_to_')).map(([k, v]) => (
                <View key={k} style={s.mRow}>
                  <View style={s.flex}>
                    <Text style={s.mName}>{NAMES[k] || k}{v.check ? <Text style={s.chk}>  tape check </Text> : null}</Text>
                    {v.source ? <Text style={s.small}>{v.source}{v.notes?.length ? ' · ' + v.notes.join('; ') : ''}</Text> : null}
                  </View>
                  <Text style={s.mVal}>{v.cm.toFixed(1)} cm</Text>
                  <Text style={s.mIn}>{v.in.toFixed(1)}″</Text>
                </View>
              ))}
              <Overlay uri={front} r={sc.run} />
              <Text style={s.small}>Measured on this phone in {(sc.run.ms / 1000).toFixed(1)} s. Proof of concept, uncalibrated.</Text>
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

// ---------- app ----------
const EMPTY: Form = {height: '', measured: true, sex: 'male', weight: '', photo: false, consent: false};

export default function App() {
  const [screen, setScreen] = useState<Screen>({name: 'home'});
  const [form, setForm] = useState<Form>(EMPTY);
  const [front, setFront] = useState('');
  const [side, setSide] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [retake, setRetake] = useState<string[]>([]);

  const photos = useRef({front: '', side: ''});
  photos.current = {front, side};
  const go = useCallback((sc: Screen) => {
    if (sc.name === 'form' || sc.name === 'home' || sc.name === 'order') {
      // leaving a measurement: delete its photos
      discard(photos.current.front);
      discard(photos.current.side);
      setFront(''); setSide('');
    }
    if (sc.name === 'form') {
      const p = sc.target?.person;
      setForm({...EMPTY, height: p?.height_cm ? String(p.height_cm) : '', weight: p?.weight_kg ? String(p.weight_kg) : '', sex: p?.sex || 'male'});
      setErr('');
    }
    setRetake([]);
    setScreen(sc);
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen.name === 'home') return false;
      if (screen.name === 'order') go({name: 'home'});
      else if (screen.name === 'scan') go({name: 'order', orderId: screen.orderId});
      else if (screen.name === 'form' || screen.name === 'tryon') go(screen.target ? {name: 'order', orderId: screen.target.orderId} : {name: 'home'});
      else setScreen({name: 'form', target: screen.target});
      return true;
    });
    return () => sub.remove();
  }, [screen, go]);

  const measure = useCallback(async (target: Target, f: Form, frontUri: string, sideUri: string, force = false) => {
    setErr('');
    setRetake([]);
    try {
      setBusy('Loading models…');
      const models = await loadModels();
      setBusy('Reading photos…');
      await new Promise<void>(r => InteractionManager.runAfterInteractions(() => r()));
      const fi = await readPhoto(frontUri);
      const si = await readPhoto(sideUri);
      setBusy('Measuring…');
      await new Promise(r => setTimeout(r, 50));
      const charts = await chartsFor(target);
      const r = await measurePhotos(fi, si, {height: Number(f.height), sex: f.sex, weight: f.weight ? Number(f.weight) : null,
        heightMeasured: f.measured, charts}, models);
      console.log('DRESSMEASURE_RESULT ' + JSON.stringify({ms: r.ms, body_cm: r.body_cm, image_raw: r.image_raw, notes: r.notes, retake: r.retake,
        sizes: Object.fromEntries(r.sizes.map(a => [a.chart, a.size]))}));
      if (r.retake.length && !force) { setRetake(r.retake); return; }
      if (r.retake.length) r.notes.unshift(...r.retake.map(x => `saved despite: ${x}; check with tape`));
      const preds = predictSizes(r.body_cm, charts, f.sex, 'photo', await store.outcomes());
      setScreen({name: 'tryon', target, method: 'photo', preds, run: r});
    } catch (e: any) {
      console.log('DRESSMEASURE_ERROR ' + String(e?.message || e));
      setErr(String(e?.message || e));
    } finally {
      setBusy('');
    }
  }, []);

  const predictHW = async (target: Target, f: Form) => {
    const charts = await chartsFor(target);
    const preds = predictSizes(bodyFromHW(f.sex, Number(f.height), Number(f.weight)), charts, f.sex, 'hw', await store.outcomes());
    setScreen({name: 'tryon', target, method: 'hw', preds});
  };

  /** Save the try-on result; outcomes of real try-ons (not specials) become learning data. */
  const saveTryOn = async (sc: Extract<Screen, {name: 'tryon'}>, st: Record<string, {size: string; outcome: string}>, tried: boolean) => {
    if (!sc.target) return;
    const h = Number(form.height), w = Number(form.weight);
    const sizes: Record<string, ItemSize> = {};
    const outs: Outcome[] = [];
    const at = new Date().toISOString().slice(0, 19);
    for (const p of sc.preds) {
      const t = st[p.chart];
      const special = t.outcome === 'special';
      const outcome = special ? 'special' : !tried || t.outcome !== 'kept' ? 'not_tried' : t.size === p.size ? 'kept' : 'changed';
      sizes[p.chart] = {size: special ? 'special' : t.size, auto: p.size, nearest: p.nearest, diff: p.diff_cm, outcome};
      if (outcome === 'kept' || outcome === 'changed') {
        outs.push({chart: p.chart, sex: form.sex, method: sc.method, height: h, weight: w, primary_cm: p.primary_cm, predicted: p.size, kept: t.size, at});
      }
    }
    const r = sc.run;
    await store.saveSizing(sc.target.orderId, sc.target.person.id, {sex: form.sex, height: h, weight: w, method: sc.method, sizes,
      measurements: r ? Object.fromEntries(Object.entries(r.measurements).map(([k, v]) => [k, v.cm])) : undefined,
      checks: r ? Object.entries(r.measurements).filter(([, v]) => v.check).map(([k]) => k) : undefined, notes: r?.notes});
    await store.addOutcomes(outs);
    await nextPending(sc.target);
  };

  // Self-test for automated checks: dressmeasure://selftest?front=<path>&side=<path>&h=175&sex=male&w=65
  // Only reads files inside this app's own storage folders.
  useEffect(() => {
    const handle = (url: string | null) => {
      if (!url || !url.startsWith('dressmeasure://selftest')) return;
      const q: Record<string, string> = {};
      for (const kv of url.split('?')[1]?.split('&') || []) { const [k, v] = kv.split('='); q[k] = decodeURIComponent(v || ''); }
      const dirs = ReactNativeBlobUtil.fs.dirs;
      const allowed = [dirs.CacheDir, dirs.DocumentDir, dirs.SDCardApplicationDir, '/storage/emulated/0/Android/data/com.dresscv.measure/'].filter(Boolean);
      if (![q.front, q.side].every(p => p && !p.includes('..') && allowed.some(d => p.startsWith(d)))) {
        console.log('DRESSMEASURE_ERROR selftest path not allowed');
        return;
      }
      const f: Form = {...EMPTY, height: q.h || '170', sex: q.sex === 'female' ? 'female' : 'male', weight: q.w || '', photo: true, consent: true};
      setForm(f); setFront('file://' + q.front); setSide('file://' + q.side);
      setScreen({name: 'review', target: null});
      measure(null, f, 'file://' + q.front, 'file://' + q.side, true);
    };
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', e => handle(e.url));
    return () => sub.remove();
  }, [measure]);

  const fromFiles = async (target: Target) => {
    try {
      const fu = await pickFile('image');
      if (!fu) return;
      const su = await pickFile('image');
      if (!su) return;
      setFront(fu); setSide(su);
      setScreen({name: 'review', target});
    } catch (e: any) { setErr(String(e?.message || e)); }
  };

  const nextPending = async (target: Target) => {
    if (!target) return go({name: 'home'});
    const o = await store.getOrder(target.orderId);
    const p = o.people.find(x => x.status === 'pending' && x.id !== target.person.id);
    go(p ? {name: 'form', target: {orderId: o.id, person: p}} : {name: 'order', orderId: o.id});
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={TEAL} />
      <SafeAreaView style={s.root} edges={['top', 'bottom']}>
        <View style={s.bar}><Text style={s.barText}>DressMeasure</Text><Text style={s.barSub}>uniform sizing station</Text></View>
        {screen.name === 'home' && <Home go={go} />}
        {screen.name === 'order' && <OrderScreen orderId={screen.orderId} go={go} />}
        {screen.name === 'scan' && <ScanScreen orderId={screen.orderId} go={go} />}
        {screen.name === 'form' && <FormScreen target={screen.target} form={form} setForm={setForm} go={go} err={err}
          onPredict={() => predictHW(screen.target, form).catch(e => setErr(String(e?.message || e)))} onFiles={() => fromFiles(screen.target)} />}
        {screen.name === 'camera' && (
          <CameraScreen key={screen.which} which={screen.which} onBack={() => setScreen({name: 'form', target: screen.target})}
            onPhoto={u => {
              if (screen.which === 'front') { setFront(u); setScreen({name: 'camera', target: screen.target, which: 'side'}); }
              else { setSide(u); setScreen({name: 'review', target: screen.target}); }
            }} />
        )}
        {screen.name === 'review' && (
          <Review front={front} side={side} busy={busy} err={err} retake={retake}
            onRetake={() => { discard(front); discard(side); setFront(''); setSide(''); setRetake([]); setScreen({name: 'camera', target: screen.target, which: 'front'}); }}
            onMeasure={force => measure(screen.target, form, front, side, force)} />
        )}
        {screen.name === 'tryon' && (
          <TryOn key={screen.preds.map(p => p.chart).join()} sc={screen} front={front} onSave={(st, tried) => saveTryOn(screen, st, tried)}
            onDone={() => go(screen.target ? {name: 'order', orderId: screen.target.orderId} : {name: 'home'})} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#fff'},
  bar: {backgroundColor: TEAL, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'baseline', gap: 8},
  barText: {color: '#fff', fontSize: 18, fontWeight: '700'},
  barSub: {color: '#d7e8eb', fontSize: 13},
  pad: {padding: 16, paddingBottom: 48},
  fill: {flex: 1},
  flex: {flex: 1},
  h1: {fontSize: 24, fontWeight: '700', color: '#14191b', marginBottom: 6},
  h2: {fontSize: 19, fontWeight: '700', color: '#14191b', marginBottom: 6},
  label: {fontSize: 14, fontWeight: '600', color: '#566166', marginTop: 14, marginBottom: 6},
  text: {fontSize: 16, color: '#14191b'},
  bold: {fontSize: 16, fontWeight: '700', color: '#14191b'},
  help: {fontSize: 14, color: '#566166', marginVertical: 12},
  small: {fontSize: 12, color: '#566166', marginTop: 2},
  link: {color: TEAL, fontWeight: '700', fontSize: 16, paddingVertical: 8},
  input: {borderWidth: 1, borderColor: '#dfe5e7', borderRadius: 8, padding: 10, fontSize: 16, minHeight: 44, color: '#14191b'},
  row: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10},
  choices: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4},
  choice: {borderWidth: 1, borderColor: TEAL, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 10},
  choiceOn: {backgroundColor: TEAL},
  choiceText: {color: TEAL, fontWeight: '600'},
  choiceTextOn: {color: '#fff'},
  btn: {backgroundColor: TEAL, borderRadius: 10, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 16},
  btnGhost: {backgroundColor: '#fff', borderWidth: 1, borderColor: TEAL},
  btnWarn: {backgroundColor: TAPE},
  btnText: {color: '#fff', fontWeight: '700', fontSize: 16},
  off: {opacity: 0.4},
  card: {backgroundColor: '#eef4f5', borderRadius: 12, padding: 14, marginTop: 12},
  cardOk: {backgroundColor: '#e3f4ea'},
  stats: {flexDirection: 'row', gap: 18, marginVertical: 12},
  statNum: {fontSize: 26, fontWeight: '800', color: TEAL},
  barRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6},
  barLabel: {width: 56, fontWeight: '600', color: '#14191b'},
  barTrack: {flex: 1, height: 16, backgroundColor: '#eef4f5', borderRadius: 4},
  barFill: {height: 16, backgroundColor: TEAL, borderRadius: 4},
  barNum: {width: 32, textAlign: 'right', color: '#14191b'},
  overlay: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: 16, justifyContent: 'space-between'},
  camTitle: {color: '#fff', fontSize: 22, fontWeight: '700', textShadowColor: '#000', textShadowRadius: 4},
  camHint: {color: '#fff', fontSize: 14, textShadowColor: '#000', textShadowRadius: 4},
  guide: {flex: 1, marginVertical: 12, marginHorizontal: '18%', borderWidth: 2, borderColor: TAPE, borderStyle: 'dashed', borderRadius: 16},
  levelBox: {alignSelf: 'center', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 6},
  levelText: {color: '#fff', fontWeight: '700'},
  thumb: {flex: 1, height: 260, borderRadius: 8, backgroundColor: '#eef4f5'},
  err: {color: RED, fontWeight: '600', marginVertical: 8},
  warn: {backgroundColor: '#fdeceb', borderRadius: 10, padding: 12, marginVertical: 12},
  warnText: {color: '#9d2a24', fontSize: 14},
  mRow: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#dfe5e7'},
  mName: {fontSize: 15, fontWeight: '600', color: '#14191b'},
  mVal: {fontSize: 16, fontWeight: '700', color: TEAL, minWidth: 80, textAlign: 'right'},
  mIn: {fontSize: 14, color: '#566166', minWidth: 48, textAlign: 'right'},
  sizeBig: {fontSize: 54, fontWeight: '800', color: TEAL},
  sizeList: {fontSize: 16, fontWeight: '800', color: TEAL, maxWidth: '45%', textAlign: 'right'},
  tipBox: {alignSelf: 'stretch', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10},
  tipText: {color: '#fff', fontWeight: '700', fontSize: 16},
  scanBox: {alignSelf: 'center', width: 240, height: 240, borderWidth: 3, borderColor: TAPE, borderRadius: 16},
  chk: {backgroundColor: TAPE, color: '#14191b', fontSize: 12, fontWeight: '700'},
  mline: {position: 'absolute', height: 3, backgroundColor: TAPE},
  mlineText: {position: 'absolute', right: -70, top: -8, fontSize: 11, fontWeight: '700', color: '#14191b', backgroundColor: 'rgba(255,255,255,.8)'},
  dot: {position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: RED},
});
