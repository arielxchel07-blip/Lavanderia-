import { supabase } from '@/lib/supabase';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform, ScrollView,
    StyleSheet,
    Text, TextInput, TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Servicios() {
  const insets = useSafeAreaInsets();
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [seleccionado, setSeleccionado] = useState(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [fecha, setFecha] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cargar = async () => {
    const { data, error } = await supabase
      .from('servicios')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) Alert.alert('Error', error.message);
    else setServicios(data);
    setCargando(false);
  };

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [])
  );

  const abrirPedido = (servicio) => {
    setSeleccionado(servicio);
    setCantidad('1');
    setFecha('');
  };

  const cantidadNum = parseFloat(cantidad) || 0;
  const total = seleccionado ? (seleccionado.precio * cantidadNum).toFixed(2) : '0.00';

  const enviarPedido = async () => {
    if (!nombre.trim()) {
      Alert.alert('Falta tu nombre', 'Escribe tu nombre para el pedido.');
      return;
    }
    if (telefono.replace(/\D/g, '').length < 10) {
      Alert.alert('Teléfono inválido', 'Escribe tu número a 10 dígitos.');
      return;
    }
    if (cantidadNum <= 0) {
      Alert.alert('Cantidad inválida', 'Escribe una cantidad mayor a 0.');
      return;
    }
    if (fecha.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(fecha.trim())) {
      Alert.alert('Fecha inválida', 'Usa el formato AAAA-MM-DD, por ejemplo 2026-12-10.');
      return;
    }
    try {
      setEnviando(true);
      const { error } = await supabase.from('pedidos').insert({
        servicio_id: seleccionado.id,
        cliente_nombre: nombre.trim(),
        cliente_telefono: telefono.replace(/\D/g, ''),
        cantidad: cantidadNum,
        fecha_recoleccion: fecha.trim() || null,
      });
      if (error) throw error;
      setSeleccionado(null);
      Alert.alert('¡Pedido enviado!', `Total aproximado: $${total}`);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <FlatList
        data={servicios}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 120 }}
        ListHeaderComponent={
          <View style={s.header}>
            <Text style={s.titulo}>🧺 Lavandería</Text>
            <Text style={s.subtitulo}>Elige un servicio y haz tu pedido</Text>
            {cargando && <ActivityIndicator style={{ marginTop: 16 }} color="#0ea5e9" />}
            {!cargando && servicios.length === 0 && (
              <Text style={s.vacio}>Todavía no hay servicios disponibles.</Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={s.card}>
            {item.imagen_url ? (
              <Image source={{ uri: item.imagen_url }} style={s.cardImg} />
            ) : (
              <View style={[s.cardImg, s.sinImg]}>
                <Text style={{ fontSize: 40 }}>🧺</Text>
              </View>
            )}
            <View style={s.cardCuerpo}>
              <Text style={s.cardNombre}>{item.nombre}</Text>
              {!!item.descripcion && <Text style={s.cardDesc}>{item.descripcion}</Text>}
              <View style={s.cardPie}>
                <View>
                  <Text style={s.cardPrecio}>${item.precio} / {item.unidad}</Text>
                  {!!item.tiempo_entrega && (
                    <Text style={s.cardInfo}>⏱ {item.tiempo_entrega}</Text>
                  )}
                </View>
                <TouchableOpacity style={s.botonPedir} onPress={() => abrirPedido(item)}>
                  <Text style={s.botonPedirTexto}>Pedir</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />

      <Modal visible={!!seleccionado} transparent animationType="slide"
        onRequestClose={() => setSeleccionado(null)}>
        <KeyboardAvoidingView style={s.fondo}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.hoja}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={s.hojaTitulo}>Pedir: {seleccionado?.nombre}</Text>

              <Text style={s.label}>Tu nombre</Text>
              <TextInput style={s.input} value={nombre} onChangeText={setNombre}
                placeholder="Ej. Ariel" placeholderTextColor="#94a3b8" />

              <Text style={s.label}>Teléfono</Text>
              <TextInput style={s.input} value={telefono} onChangeText={setTelefono}
                keyboardType="phone-pad" placeholder="10 dígitos" placeholderTextColor="#94a3b8" />

              <View style={s.fila}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>Cantidad ({seleccionado?.unidad})</Text>
                  <TextInput style={s.input} value={cantidad} onChangeText={setCantidad}
                    keyboardType="decimal-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>Recolección</Text>
                  <TextInput style={s.input} value={fecha} onChangeText={setFecha}
                    placeholder="AAAA-MM-DD" placeholderTextColor="#94a3b8" />
                </View>
              </View>

              <Text style={s.total}>Total aproximado: ${total}</Text>

              <TouchableOpacity style={[s.boton, enviando && { opacity: 0.6 }]}
                onPress={enviarPedido} disabled={enviando}>
                {enviando
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.botonTexto}>Enviar pedido</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={s.cancelar} onPress={() => setSeleccionado(null)}>
                <Text style={s.cancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  titulo: { fontSize: 28, fontWeight: '800', color: '#0c4a6e' },
  subtitulo: { fontSize: 15, color: '#0369a1', marginTop: 2 },
  vacio: { color: '#64748b', marginTop: 16 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 20, marginBottom: 16,
    borderRadius: 20, overflow: 'hidden',
    shadowColor: '#0c4a6e', shadowOpacity: 0.1, shadowRadius: 10, elevation: 3,
  },
  cardImg: { width: '100%', height: 160 },
  sinImg: { backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center' },
  cardCuerpo: { padding: 14 },
  cardNombre: { fontSize: 18, fontWeight: '800', color: '#0c4a6e' },
  cardDesc: { color: '#475569', marginTop: 4 },
  cardPie: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 12,
  },
  cardPrecio: { fontSize: 17, fontWeight: '800', color: '#0284c7' },
  cardInfo: { color: '#64748b', fontSize: 12, marginTop: 2 },
  botonPedir: {
    backgroundColor: '#0ea5e9', paddingHorizontal: 22,
    paddingVertical: 10, borderRadius: 999,
  },
  botonPedirTexto: { color: '#fff', fontWeight: '800' },
  fondo: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  hoja: {
    backgroundColor: '#f0f9ff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 22, maxHeight: '90%',
  },
  hojaTitulo: { fontSize: 20, fontWeight: '800', color: '#0c4a6e', marginBottom: 4 },
  label: { fontSize: 13, fontWeight: '700', color: '#075985', marginTop: 12, marginBottom: 4 },
  input: {
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#bae6fd',
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#0f172a',
  },
  fila: { flexDirection: 'row', gap: 12 },
  total: { fontSize: 18, fontWeight: '800', color: '#0c4a6e', marginTop: 18 },
  boton: {
    backgroundColor: '#0ea5e9', borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', marginTop: 16,
  },
  botonTexto: { color: '#fff', fontWeight: '800', fontSize: 16 },
  cancelar: { alignItems: 'center', paddingVertical: 14 },
  cancelarTexto: { color: '#0369a1', fontWeight: '700' },
});