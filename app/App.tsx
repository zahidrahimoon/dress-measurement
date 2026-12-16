/**
 * DressMeasure: photo-based tailoring measurements and uniform sizing, fully on the phone.
 * No server: models (TFLite), measuring, sizing, orders and exports all run on the device.
 * Screens: home (orders) -> order (roster, progress, exports) -> measure (form, photos) -> result.
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator, BackHandler, Image, InteractionManager, Linking, Pressable, ScrollView, Share,
  StatusBar, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {Camera, useCameraDevice, useCameraFormat, useCameraPermission} from 'react-native-vision-camera';
import {accelerometer, setUpdateIntervalForType, SensorTypes} from 'react-native-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {keepLocalCopy, pick, types} from '@react-native-documents/picker';
import {loadModels, readPhoto} from './src/measure/device';
import {measurePhotos, RunResult} from './src/measure/run';
import {CHARTS, Sex} from './src/measure/pipeline';
import {exportCsv, Order, Person, Store, summary, tailorCards} from './src/measure/store';

const TEAL = '#0b5563';
const TAPE = '#ffd23f';
const RED = '#d6453d';
const LEVEL_TOL = 3;
const store = new Store(AsyncStorage);

const NAMES: Record<string, string> = {
  height: 'Height', kameez_length: 'Kameez length', shoulder: 'Shoulder (teera)', sleeve: 'Sleeve (baanh)',
  chest: 'Chest (chhaati)', waist: 'Waist (kamar)', hip: 'Hip', neck: 'Neck (gala)', armhole: 'Armhole (baghal)',
  bicep: 'Bicep (baazu)', wrist: 'Wrist', shalwar_length: 'Shalwar length', inseam: 'Inseam', thigh: 'Thigh (patt)',
  ankle: 'Ankle', kameez_to_hip: 'Kameez to hip', kameez_to_knee: 'Kameez to knee', kameez_to_ankle: 'Kameez to ankle',
  cuff: 'Cuff', paincha: 'Paincha',
};

type Form = {height: string; measured: boolean; sex: Sex; weight: string; fit: string; hem: string; paincha: string; consent: boolean};
type Target = {orderId: number; person: Person} | null;
type Screen =
  | {name: 'home'}
  | {name: 'order'; orderId: number}
  | {name: 'form'; target: Target}
  | {name: 'camera'; target: Target; which: 'front' | 'side'}
  | {name: 'review'; target: Target}
  | {name: 'result'; target: Target; result: RunResult};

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
  const [title, setTitle] = useState('');
  const [chart, setChart] = useState(CHARTS[0].name);
  const load = useCallback(() => { store.all().then(setOrders); }, []);
  useEffect(load, [load]);
  const create = async () => {
    if (!client.trim() || !title.trim()) return;
    const id = await store.createOrder(client.trim(), title.trim(), chart);
    setClient(''); setTitle('');
    go({name: 'order', orderId: id});
  };
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Text style={s.h1}>Orders</Text>
      <Text style={s.help}>Everything runs on this phone. Photos are never stored, only measurements.</Text>
      {orders.map(o => {
        const m = o.people.filter(p => p.status === 'measured').length;
        return (
          <Pressable key={o.id} style={s.card} onPress={() => go({name: 'order', orderId: o.id})}>
            <Text style={s.bold}>{o.client} · {o.title}</Text>
            <Text style={s.small}>{m} of {o.people.length} measured · {CHARTS.find(c => c.name === o.chart)?.title}</Text>
          </Pressable>
        );
      })}
      {!orders.length && <Text style={s.small}>No orders yet. Create one below, or use quick measure.</Text>}
      <View style={s.card}>
        <Text style={s.bold}>New order</Text>
        <Label>Client</Label>
        <TextInput style={s.input} value={client} onChangeText={setClient} placeholder="ABC Bank" />
        <Label>Programme</Label>
        <TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="Staff uniforms 2027" />
        <Label>Size chart</Label>
        <Choice value={chart} options={CHARTS.map(c => c.name)} onChange={setChart} labels={Object.fromEntries(CHARTS.map(c => [c.name, c.title]))} />
        <Btn title="Create order" onPress={create} disabled={!client.trim() || !title.trim()} />
      </View>
      <Btn title="Quick measure (no order)" kind="ghost" onPress={() => go({name: 'form', target: null})} />
    </ScrollView>
  );
}

function OrderScreen({orderId, go}: {orderId: number; go: (sc: Screen) => void}) {
  const [o, setO] = useState<Order | null>(null);
  const [q, setQ] = useState('');
  const [show, setShow] = useState<'pending' | 'measured' | 'all'>('pending');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [dept, setDept] = useState('');
  const [msg, setMsg] = useState('');
  const load = useCallback(() => { store.getOrder(orderId).then(setO); }, [orderId]);
  useEffect(load, [load]);
  if (!o) return <ActivityIndicator style={{marginTop: 40}} color={TEAL} />;
  const sm = summary(o);
  const chart = CHARTS.find(c => c.name === o.chart)!;
  const sizes = [...chart.sizes.map(x => x.name), 'special'];
  const mx = Math.max(1, ...Object.values(sm.by_size));
  const diffKeys = Object.keys(chart.sizes[0].body);
  const people = o.people.filter(p => (show === 'all' || p.status === show) &&
    `${p.code} ${p.name} ${p.dept || ''}`.toLowerCase().includes(q.toLowerCase()));
  const safe = (t: string) => t.replace(/[^A-Za-z0-9]+/g, '_');
  const run = async (f: () => Promise<string | void>) => { try { const r = await f(); if (r) setMsg(r); } catch (e: any) { setMsg(String(e.message || e)); } };
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Pressable onPress={() => go({name: 'home'})}><Text style={s.link}>‹ Orders</Text></Pressable>
      <Text style={s.h1}>{o.client}</Text>
      <Text style={s.small}>{o.title} · {chart.title}</Text>
      <View style={s.stats}>
        {[[sm.people, 'people'], [sm.measured, 'measured'], [sm.pending, 'pending'], [sm.special, 'special']].map(([v, l]) => (
          <View key={String(l)}><Text style={s.statNum}>{v}</Text><Text style={s.small}>{l}</Text></View>
        ))}
      </View>
      {sizes.map(z => (
        <View key={z} style={s.barRow}>
          <Text style={s.barLabel}>{z}</Text>
          <View style={s.barTrack}><View style={[s.barFill, {width: `${((sm.by_size[z] || 0) / mx) * 100}%`}, z === 'special' && {backgroundColor: RED}]} /></View>
          <Text style={s.barNum}>{sm.by_size[z] || 0}</Text>
        </View>
      ))}
      {Object.keys(sm.by_dept).length > 0 && (
        <View style={s.card}>
          <Text style={s.bold}>To make incl. {sm.spare_pct}% spare: {Object.entries(sm.to_make).map(([k, v]) => `${k} ${v}`).join(', ') || '-'}</Text>
          {Object.entries(sm.by_dept).map(([d, c]) => (
            <Text key={d} style={s.small}>{d}: {Object.entries(c).map(([k, v]) => `${k} ${v}`).join(' · ')}</Text>
          ))}
        </View>
      )}
      <View style={s.row}>
        <View style={s.flex}><Btn title="Share CSV" onPress={() => run(async () => { await Share.share({title: 'Order CSV', message: exportCsv(o, diffKeys)}); })} /></View>
        <View style={s.flex}><Btn title="Tailor cards" kind="ghost" onPress={() => run(async () => { await Share.share({title: 'Tailor cards', message: tailorCards(o)}); })} /></View>
      </View>
      <Btn title="Save CSV + cards to Downloads" kind="ghost" onPress={() => run(async () => {
        const a = await saveToDownloads(`${safe(o.client)}_${safe(o.title)}.csv`, exportCsv(o, diffKeys), 'text/csv');
        await saveToDownloads(`${safe(o.client)}_${safe(o.title)}_cards.txt`, tailorCards(o), 'text/plain');
        return `Saved to ${a.replace(/[^/]+$/, '')}`;
      })} />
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
          <Text style={[s.sizeSmall, p.size === 'special' && {color: RED}]}>{p.size || '—'}</Text>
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
        <Text style={s.small}>CSV columns: code, name, dept, sex, height_cm, weight_kg</Text>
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

function FormScreen({target, form, setForm, go, onFiles, err}: {target: Target; form: Form; setForm: (f: Form) => void;
  go: (sc: Screen) => void; onFiles: () => void; err: string}) {
  const h = Number(form.height);
  const ok = h > 100 && h < 230 && form.consent;
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Pressable onPress={() => go(target ? {name: 'order', orderId: target.orderId} : {name: 'home'})}><Text style={s.link}>‹ Back</Text></Pressable>
      <Text style={s.h1}>{target ? `${target.person.code} · ${target.person.name}` : 'Quick measure'}</Text>
      {target?.person.status === 'measured' && <Text style={s.small}>Already measured (size {target.person.size}). Measuring again replaces it.</Text>}
      <Label>Height (cm)</Label>
      <TextInput style={s.input} value={form.height} keyboardType="decimal-pad" onChangeText={v => setForm({...form, height: v})} />
      <View style={s.row}><Switch value={form.measured} onValueChange={v => setForm({...form, measured: v})} /><Text style={s.text}>Height measured with a tape</Text></View>
      <Label>Sex</Label>
      <Choice value={form.sex} options={['male', 'female']} onChange={v => setForm({...form, sex: v})} />
      <Label>Weight (kg, recommended)</Label>
      <TextInput style={s.input} value={form.weight} keyboardType="decimal-pad" onChangeText={v => setForm({...form, weight: v})} />
      {!target && (
        <>
          <Label>Fit</Label>
          <Choice value={form.fit} options={['slim', 'fitted', 'regular', 'loose']} onChange={v => setForm({...form, fit: v})} />
          <Label>Kameez hem</Label>
          <Choice value={form.hem} options={['kameez_to_hip', 'kameez_to_knee', 'kameez_to_ankle']} onChange={v => setForm({...form, hem: v})}
            labels={{kameez_to_hip: 'Hip', kameez_to_knee: 'Knee', kameez_to_ankle: 'Ankle'}} />
          <Label>Paincha</Label>
          <Choice value={form.paincha} options={['churidar', 'plain', 'patiala']} onChange={v => setForm({...form, paincha: v})} />
        </>
      )}
      <View style={[s.row, s.card]}>
        <Switch value={form.consent} onValueChange={v => setForm({...form, consent: v})} />
        <Text style={[s.text, s.flex]}>Person agreed to be photographed. Photos are not stored, only measurements.</Text>
      </View>
      <Text style={s.help}>Fitted clothing, feet slightly apart, arms out 30–45°. Phone upright at waist height, 2.5–3 m away, plain background.</Text>
      {err ? <Text style={s.err}>{err}</Text> : null}
      <Btn title="Take front photo" disabled={!ok} onPress={() => go({name: 'camera', target, which: 'front'})} />
      <Btn title="Use photos from files (front, then side)" kind="ghost" disabled={!ok} onPress={onFiles} />
    </ScrollView>
  );
}

function CameraScreen({which, onPhoto, onBack}: {which: 'front' | 'side'; onPhoto: (uri: string) => void; onBack: () => void}) {
  const {hasPermission, requestPermission} = useCameraPermission();
  const device = useCameraDevice('back');
  const format = useCameraFormat(device, [{photoResolution: {width: 1920, height: 1080}}]);
  const cam = useRef<Camera>(null);
  const {pitch, roll} = useLevel();
  const [busy, setBusy] = useState(false);
  const level = Math.abs(pitch) < LEVEL_TOL && Math.abs(roll) < LEVEL_TOL;
  useEffect(() => { if (!hasPermission) requestPermission(); }, [hasPermission, requestPermission]);
  if (!hasPermission) return <Text style={[s.text, s.pad]}>Camera permission is needed.</Text>;
  if (!device) return <Text style={[s.text, s.pad]}>No back camera found.</Text>;
  const shoot = async () => {
    if (!cam.current) return;
    setBusy(true);
    try { onPhoto('file://' + (await cam.current.takePhoto()).path); } finally { setBusy(false); }
  };
  return (
    <View style={s.fill}>
      <Camera ref={cam} style={s.fill} device={device} format={format} isActive photo />
      <View style={s.overlay} pointerEvents="box-none">
        <Text style={s.camTitle}>{which === 'front' ? 'Front photo' : 'Side photo'}</Text>
        <Text style={s.camHint}>{which === 'front' ? 'Facing the camera, arms out 30–45°, feet apart' : 'Turned 90°, arms relaxed, whole body in frame'}</Text>
        <View style={s.guide} pointerEvents="none" />
        <View style={[s.levelBox, {backgroundColor: level ? '#1f8a5b' : RED}]}>
          <Text style={s.levelText}>{level ? 'Level ✓' : `Tilt ${pitch.toFixed(0)}° / ${roll.toFixed(0)}° — hold upright`}</Text>
        </View>
        <View style={s.row}>
          <View style={s.flex}><Btn title="Back" kind="ghost" onPress={onBack} /></View>
          <View style={s.flex}><Btn title={busy ? '…' : level ? 'Capture' : 'Capture anyway'} kind={level ? 'solid' : 'warn'} disabled={busy} onPress={shoot} /></View>
        </View>
      </View>
    </View>
  );
}

function Review({front, side, busy, err, onMeasure, onRetake}: {front: string; side: string; busy: string; err: string; onMeasure: () => void; onRetake: () => void}) {
  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Text style={s.h1}>Check the photos</Text>
      <View style={s.row}>
        <Image source={{uri: front}} style={s.thumb} resizeMode="contain" />
        <Image source={{uri: side}} style={s.thumb} resizeMode="contain" />
      </View>
      <Text style={s.help}>Whole body visible, feet in frame, arms away from the body in the front photo.</Text>
      {err ? <Text style={s.err}>{err}</Text> : null}
      {busy ? (
        <View style={s.card}><ActivityIndicator size="large" color={TEAL} /><Text style={[s.text, {textAlign: 'center', marginTop: 8}]}>{busy}</Text></View>
      ) : (
        <>
          <Btn title="Measure on this phone" onPress={onMeasure} />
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

function Results({r, target, front, onNext, onDone, onOverride}: {r: RunResult; target: Target; front: string;
  onNext: () => void; onDone: () => void; onOverride: (size: string) => void}) {
  const chart = target ? CHARTS.find(c => c.name === r.size?.chart) : undefined;
  const [size, setSize] = useState(r.size?.size || '');
  return (
    <ScrollView contentContainerStyle={s.pad}>
      {r.size && (
        <View style={s.card}>
          <Text style={s.small}>Allocated size ({r.size.chart})</Text>
          <Text style={[s.sizeBig, size === 'special' && {color: RED}]}>{size}</Text>
          {r.size.fit_notes.map((n, i) => <Text key={i} style={s.small}>• {n}</Text>)}
          {chart && (
            <>
              <Label>Override after try-on</Label>
              <Choice value={size} options={[...chart.sizes.map(x => x.name), 'special']} onChange={v => { setSize(v); onOverride(v); }} />
            </>
          )}
        </View>
      )}
      {r.notes.length > 0 && <View style={s.warn}>{r.notes.map((n, i) => <Text key={i} style={s.warnText}>• {n}</Text>)}</View>}
      <Text style={s.h2}>Body measurements</Text>
      {Object.entries(r.measurements).map(([k, v]) => (
        <View key={k} style={s.mRow}>
          <View style={s.flex}>
            <Text style={s.mName}>{NAMES[k] || k}{v.check ? <Text style={s.chk}>  tape by hand </Text> : null}</Text>
            {v.source ? <Text style={s.small}>{v.source}{v.notes?.length ? ' · ' + v.notes.join('; ') : ''}</Text> : null}
          </View>
          <Text style={s.mVal}>{v.cm.toFixed(1)} cm</Text>
          <Text style={s.mIn}>{v.in.toFixed(1)}″</Text>
        </View>
      ))}
      <Text style={[s.h2, {marginTop: 18}]}>Cutting numbers</Text>
      <Text style={s.small}>{r.garment.fit} fit, {r.garment.paincha_style} paincha</Text>
      {Object.entries(r.garment.cm).map(([k, v]) => (
        <View key={k} style={s.mRow}>
          <Text style={[s.mName, s.flex]}>{NAMES[k] || k}</Text>
          <Text style={s.mVal}>{v.toFixed(1)} cm</Text>
          <Text style={s.mIn}>{(v / 2.54).toFixed(1)}″</Text>
        </View>
      ))}
      <Text style={[s.h2, {marginTop: 18}]}>What was measured</Text>
      <Overlay uri={front} r={r} />
      <Text style={s.small}>Measured on this phone in {(r.ms / 1000).toFixed(1)} s. Proof of concept, uncalibrated.</Text>
      {target ? (
        <>
          <Btn title="Next pending person" onPress={onNext} />
          <Btn title="Back to order" kind="ghost" onPress={onDone} />
        </>
      ) : (
        <Btn title="Done" onPress={onDone} />
      )}
    </ScrollView>
  );
}

// ---------- app ----------
const EMPTY: Form = {height: '', measured: true, sex: 'male', weight: '', fit: 'regular', hem: 'kameez_to_knee', paincha: 'plain', consent: false};

export default function App() {
  const [screen, setScreen] = useState<Screen>({name: 'home'});
  const [form, setForm] = useState<Form>(EMPTY);
  const [front, setFront] = useState('');
  const [side, setSide] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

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
    setScreen(sc);
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen.name === 'home') return false;
      if (screen.name === 'order') go({name: 'home'});
      else if (screen.name === 'form' || screen.name === 'result') go(screen.target ? {name: 'order', orderId: screen.target.orderId} : {name: 'home'});
      else setScreen({name: 'form', target: screen.target});
      return true;
    });
    return () => sub.remove();
  }, [screen, go]);

  const measure = useCallback(async (target: Target, f: Form, frontUri: string, sideUri: string) => {
    setErr('');
    try {
      setBusy('Loading models…');
      const models = await loadModels();
      setBusy('Reading photos…');
      await new Promise<void>(r => InteractionManager.runAfterInteractions(() => r()));
      const fi = await readPhoto(frontUri);
      const si = await readPhoto(sideUri);
      setBusy('Measuring…');
      await new Promise(r => setTimeout(r, 50));
      const chartName = target ? (await store.getOrder(target.orderId)).chart : undefined;
      const r = await measurePhotos(fi, si, {height: Number(f.height), sex: f.sex, weight: f.weight ? Number(f.weight) : null,
        heightMeasured: f.measured, fit: f.fit, hem: f.hem, paincha: f.paincha, chart: CHARTS.find(c => c.name === chartName)}, models);
      if (target && r.size) await store.saveMeasurement(target.orderId, target.person.id, f.sex, Number(f.height), f.weight ? Number(f.weight) : null, r, r.size);
      console.log('DRESSMEASURE_RESULT ' + JSON.stringify({ms: r.ms, body_cm: r.body_cm, image_raw: r.image_raw, notes: r.notes, size: r.size?.size}));
      setScreen({name: 'result', target, result: r});
    } catch (e: any) {
      console.log('DRESSMEASURE_ERROR ' + String(e?.message || e));
      setErr(String(e?.message || e));
    } finally {
      setBusy('');
    }
  }, []);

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
      const f: Form = {...EMPTY, height: q.h || '170', sex: q.sex === 'female' ? 'female' : 'male', weight: q.w || '', consent: true};
      setForm(f); setFront('file://' + q.front); setSide('file://' + q.side);
      setScreen({name: 'review', target: null});
      measure(null, f, 'file://' + q.front, 'file://' + q.side);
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
        <View style={s.bar}><Text style={s.barText}>DressMeasure</Text><Text style={s.barSub}>on-device</Text></View>
        {screen.name === 'home' && <Home go={go} />}
        {screen.name === 'order' && <OrderScreen orderId={screen.orderId} go={go} />}
        {screen.name === 'form' && <FormScreen target={screen.target} form={form} setForm={setForm} go={go} err={err} onFiles={() => fromFiles(screen.target)} />}
        {screen.name === 'camera' && (
          <CameraScreen which={screen.which} onBack={() => setScreen({name: 'form', target: screen.target})}
            onPhoto={u => {
              if (screen.which === 'front') { setFront(u); setScreen({name: 'camera', target: screen.target, which: 'side'}); }
              else { setSide(u); setScreen({name: 'review', target: screen.target}); }
            }} />
        )}
        {screen.name === 'review' && (
          <Review front={front} side={side} busy={busy} err={err} onRetake={() => setScreen({name: 'form', target: screen.target})}
            onMeasure={() => measure(screen.target, form, front, side)} />
        )}
        {screen.name === 'result' && (
          <Results r={screen.result} target={screen.target} front={front}
            onOverride={sz => { if (screen.target) store.setSize(screen.target.orderId, screen.target.person.id, sz); }}
            onNext={() => nextPending(screen.target)}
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
  sizeSmall: {fontSize: 20, fontWeight: '800', color: TEAL, minWidth: 48, textAlign: 'right'},
  chk: {backgroundColor: TAPE, color: '#14191b', fontSize: 12, fontWeight: '700'},
  mline: {position: 'absolute', height: 3, backgroundColor: TAPE},
  mlineText: {position: 'absolute', right: -70, top: -8, fontSize: 11, fontWeight: '700', color: '#14191b', backgroundColor: 'rgba(255,255,255,.8)'},
  dot: {position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: RED},
});
