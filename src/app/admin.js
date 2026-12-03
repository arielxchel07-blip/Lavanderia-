import { supabase } from '@/lib/supabase';
import { decode } from 'base64-arraybuffer';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const UNIDADES = ['kilo', 'pieza'];
const ESTADOS = ['recibido', 'lavando', 'listo', 'entregado'];

export default function Admin() {
  const insets = useSafeAreaInsets();
  const [servicios, setServicios] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [tiempo, setTiempo] = useState('');
  const [unidad, setUnidad] = useState('kilo');
  const [foto, setFoto] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from('servicios')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) Alert.alert('Error', error.message);
    else setServicios(data);
        const { data: ped } = await supabase
      .from('pedidos')
      .select('*, servicios(nombre, unidad)')
      .order('created_at', { ascending: false });
    if (ped) setPedidos(ped);
    setCargando(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const elegirFoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.6,
      base64: true,
    });
    if (!res.canceled) setFoto(res.assets[0]);
  };

  const subirFoto = async () => {
    const ruta = `servicios/${Date.now()}.jpg`;
    const { error } = await supabase.storage
      .from('Servicios')
      .upload(ruta, decode(foto.base64), { contentType: 'image/jpeg' });
    if (error) throw error;
    return supabase.storage.from('Servicios').getPublicUrl(ruta).data.publicUrl;
  };

  const guardar = async () => {
    if (!nombre.trim() || !precio.trim()) {
      Alert.alert('Faltan datos', 'El nombre y el precio son obligatorios.');
      return;
    }
    const precioNum = parseFloat(precio);
    if (isNaN(precioNum)) {
      Alert.alert('Precio inválido', 'Escribe solo números, por ejemplo 25.');
      return;
    }
    try {
      setGuardando(true);
      const imagen_url = foto ? await subirFoto() : null;
      const { error } = await supabase.from('servicios').insert({
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        precio: precioNum,
        unidad,
        tiempo_entrega: tiempo.trim(),
        imagen_url,
      });
      if (error) throw error;
      setNombre(''); setDescripcion(''); setPrecio(''); setTiempo('');
      setUnidad('kilo'); setFoto(null);
      await cargar();
      Alert.alert('Listo', 'Servicio agregado.');
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = (item) => {
    Alert.alert('Eliminar', `¿Borrar "${item.nombre}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('servicios').delete().eq('id', item.id);
          if (error) Alert.alert('Error', error.message);
          else cargar();
        },
      },
    ]);
  };

    const cambiarEstado = async (id, estado) => {
    const { error } = await supabase.from('pedidos').update({ estado }).eq('id', id);
    if (error) Alert.alert('Error', error.message);
    else setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, estado } : p)));
  };


  const formulario = (
    <View style={s.form}>
      <Text style={s.titulo}>Nuevo servicio</Text>

      <TouchableOpacity style={s.fotoBox} onPress={elegirFoto} activeOpacity={0.8}>
        {foto ? (
          <Image source={{ uri: foto.uri }} style={s.fotoPreview} />
        ) : (
          <Text style={s.fotoTexto}>📷 Toca para elegir una foto</Text>
        )}
      </TouchableOpacity>

      <Text style={s.label}>Nombre</Text>
      <TextInput style={s.input} value={nombre} onChangeText={setNombre}
        placeholder="Ej. Lavado por kilo" placeholderTextColor="#94a3b8" />

      <Text style={s.label}>Descripción</Text>
      <TextInput style={[s.input, { height: 80 }]} value={descripcion}
        onChangeText={setDescripcion} multiline
        placeholder="Qué incluye el servicio" placeholderTextColor="#94a3b8" />

      <View style={s.fila}>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Precio ($)</Text>
          <TextInput style={s.input} value={precio} onChangeText={setPrecio}
            keyboardType="decimal-pad" placeholder="25" placeholderTextColor="#94a3b8" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Entrega</Text>
          <TextInput style={s.input} value={tiempo} onChangeText={setTiempo}
            placeholder="24 horas" placeholderTextColor="#94a3b8" />
        </View>
      </View>

      <Text style={s.label}>Se cobra por</Text>
      <View style={s.fila}>
        {UNIDADES.map((u) => (
          <TouchableOpacity key={u} onPress={() => setUnidad(u)}
            style={[s.chip, unidad === u && s.chipActivo]}>
            <Text style={[s.chipTexto, unidad === u && s.chipTextoActivo]}>{u}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={[s.boton, guardando && { opacity: 0.6 }]}
        onPress={guardar} disabled={guardando}>
        {guardando ? <ActivityIndicator color="#fff" /> : <Text style={s.botonTexto}>Guardar servicio</Text>}
      </TouchableOpacity>

      <Text style={[s.titulo, { marginTop: 28 }]}>Servicios registrados</Text>
      {cargando && <ActivityIndicator style={{ marginTop: 12 }} color="#0ea5e9" />}
      {!cargando && servicios.length === 0 && (
        <Text style={s.vacio}>Todavía no hay servicios.</Text>
      )}
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: '#f0f9ff' }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 120 }}
      data={servicios}
      keyExtractor={(i) => i.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={formulario}
            ListFooterComponent={
        <View style={{ padding: 20 }}>
          <Text style={s.titulo}>Pedidos recibidos</Text>
          {pedidos.length === 0 && <Text style={s.vacio}>Todavía no hay pedidos.</Text>}
          {pedidos.map((p) => (
            <View key={p.id} style={s.pedido}>
              <Text style={s.cardNombre}>{p.servicios?.nombre || 'Servicio'}</Text>
              <Text style={s.cardInfo}>👤 {p.cliente_nombre} · 📞 {p.cliente_telefono}</Text>
              <Text style={s.cardInfo}>Cantidad: {p.cantidad} {p.servicios?.unidad || ''}</Text>
              {!!p.fecha_recoleccion && (
                <Text style={s.cardInfo}>Recolección: {p.fecha_recoleccion}</Text>
              )}
              <View style={s.estados}>
                {ESTADOS.map((e) => (
                  <TouchableOpacity key={e} onPress={() => cambiarEstado(p.id, e)}
                    style={[s.chip, p.estado === e && s.chipActivo]}>
                    <Text style={[s.chipTexto, p.estado === e && s.chipTextoActivo]}>{e}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </View>
      }
      renderItem={({ item }) => (
        <View style={s.card}>
          {item.imagen_url ? (
            <Image source={{ uri: item.imagen_url }} style={s.cardImg} />
          ) : (
            <View style={[s.cardImg, s.sinImg]}><Text style={{ fontSize: 28 }}>🧺</Text></View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={s.cardNombre}>{item.nombre}</Text>
            <Text style={s.cardPrecio}>${item.precio} / {item.unidad}</Text>
            {!!item.tiempo_entrega && <Text style={s.cardInfo}>⏱ {item.tiempo_entrega}</Text>}
          </View>
          <TouchableOpacity onPress={() => eliminar(item)} style={s.borrar}>
            <Text style={{ fontSize: 18 }}>🗑️</Text>
          </TouchableOpacity>
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  form: { padding: 20 },
  titulo: { fontSize: 22, fontWeight: '800', color: '#0c4a6e', marginBottom: 12 },
  fotoBox: {
    height: 170, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed',
    borderColor: '#7dd3fc', backgroundColor: '#e0f2fe',
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 8,
  },
  fotoPreview: { width: '100%', height: '100%' },
  fotoTexto: { color: '#0369a1', fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', color: '#075985', marginTop: 12, marginBottom: 4 },
  input: {
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#bae6fd',
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#0f172a',
  },
  fila: { flexDirection: 'row', gap: 12 },
  chip: {
    paddingHorizontal: 18, paddingVertical: 9, borderRadius: 999,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#bae6fd',
  },
  chipActivo: { backgroundColor: '#0ea5e9', borderColor: '#0ea5e9' },
  chipTexto: { color: '#0369a1', fontWeight: '600' },
  chipTextoActivo: { color: '#fff' },
  boton: {
    backgroundColor: '#0ea5e9', borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', marginTop: 22,
  },
  botonTexto: { color: '#fff', fontWeight: '800', fontSize: 16 },
  vacio: { color: '#64748b', marginTop: 8 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff',
    marginHorizontal: 20, marginBottom: 12, padding: 10, borderRadius: 16,
    shadowColor: '#0c4a6e', shadowOpacity: 0.08, shadowRadius: 8, elevation: 2,
  },
  cardImg: { width: 72, height: 72, borderRadius: 12 },
  sinImg: { backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center' },
  cardNombre: { fontSize: 16, fontWeight: '700', color: '#0c4a6e' },
  cardPrecio: { color: '#0284c7', fontWeight: '700', marginTop: 2 },
  cardInfo: { color: '#64748b', fontSize: 12, marginTop: 2 },
  borrar: { padding: 8 },

    pedido: {
    backgroundColor: '#fff', padding: 14, borderRadius: 16, marginTop: 12,
    shadowColor: '#0c4a6e', shadowOpacity: 0.08, shadowRadius: 8, elevation: 2,
  },
  estados: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }
});