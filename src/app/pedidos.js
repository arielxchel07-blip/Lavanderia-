import { supabase } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text, TextInput, TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ESTADOS = {
  recibido:  { texto: 'Recibido',  emoji: '📥', fondo: '#e0f2fe', color: '#0369a1' },
  lavando:   { texto: 'Lavando',   emoji: '🫧', fondo: '#fef3c7', color: '#b45309' },
  listo:     { texto: 'Listo',     emoji: '✅', fondo: '#dcfce7', color: '#15803d' },
  entregado: { texto: 'Entregado', emoji: '🚚', fondo: '#e2e8f0', color: '#475569' },
};

export default function MisPedidos() {
  const insets = useSafeAreaInsets();
  const [telefono, setTelefono] = useState('');
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);

  const buscar = async (tel) => {
    const limpio = tel.replace(/\D/g, '');
    if (limpio.length < 10) {
      Alert.alert('Teléfono inválido', 'Escribe tu número a 10 dígitos.');
      return;
    }
    setCargando(true);
    const { data, error } = await supabase
      .from('pedidos')
      .select('*, servicios(nombre, unidad)')
      .eq('cliente_telefono', limpio)
      .order('created_at', { ascending: false });
    if (error) Alert.alert('Error', error.message);
    else {
      setPedidos(data);
      setBuscado(true);
      await AsyncStorage.setItem('telefono_cliente', limpio);
    }
    setCargando(false);
  };

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const guardado = await AsyncStorage.getItem('telefono_cliente');
        if (guardado) {
          setTelefono(guardado);
          buscar(guardado);
        }
      })();
    }, [])
  );

  return (
    <FlatList
      style={{ backgroundColor: '#f0f9ff' }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 120 }}
      data={pedidos}
      keyExtractor={(i) => i.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={s.header}>
          <Text style={s.titulo}>📋 Mis pedidos</Text>
          <Text style={s.subtitulo}>Escribe tu teléfono para ver cómo van</Text>
          <View style={s.fila}>
            <TextInput
              style={[s.input, { flex: 1 }]}
              value={telefono}
              onChangeText={setTelefono}
              keyboardType="phone-pad"
              placeholder="10 dígitos"
              placeholderTextColor="#94a3b8"
            />
            <TouchableOpacity style={s.boton} onPress={() => buscar(telefono)}>
              <Text style={s.botonTexto}>Buscar</Text>
            </TouchableOpacity>
          </View>
          {cargando && <ActivityIndicator style={{ marginTop: 16 }} color="#0ea5e9" />}
          {!cargando && buscado && pedidos.length === 0 && (
            <Text style={s.vacio}>No encontramos pedidos con ese número.</Text>
          )}
        </View>
      }
      renderItem={({ item }) => {
        const e = ESTADOS[item.estado] || ESTADOS.recibido;
        return (
          <View style={s.card}>
            <View style={s.cardTop}>
              <Text style={s.cardNombre}>{item.servicios?.nombre || 'Servicio'}</Text>
              <View style={[s.badge, { backgroundColor: e.fondo }]}>
                <Text style={[s.badgeTexto, { color: e.color }]}>
                  {e.emoji} {e.texto}
                </Text>
              </View>
            </View>
            <Text style={s.cardInfo}>
              Cantidad: {item.cantidad} {item.servicios?.unidad || ''}
            </Text>
            {!!item.fecha_recoleccion && (
              <Text style={s.cardInfo}>Recolección: {item.fecha_recoleccion}</Text>
            )}
            <Text style={s.cardFecha}>
              Pedido el {new Date(item.created_at).toLocaleDateString('es-MX')}
            </Text>
          </View>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  titulo: { fontSize: 28, fontWeight: '800', color: '#0c4a6e' },
  subtitulo: { fontSize: 15, color: '#0369a1', marginTop: 2, marginBottom: 14 },
  fila: { flexDirection: 'row', gap: 10 },
  input: {
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#bae6fd',
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#0f172a',
  },
  boton: {
    backgroundColor: '#0ea5e9', borderRadius: 12,
    paddingHorizontal: 20, justifyContent: 'center',
  },
  botonTexto: { color: '#fff', fontWeight: '800' },
  vacio: { color: '#64748b', marginTop: 16 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 20, marginBottom: 12,
    padding: 14, borderRadius: 16,
    shadowColor: '#0c4a6e', shadowOpacity: 0.08, shadowRadius: 8, elevation: 2,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardNombre: { fontSize: 16, fontWeight: '800', color: '#0c4a6e', flex: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeTexto: { fontSize: 12, fontWeight: '800' },
  cardInfo: { color: '#475569', marginTop: 6 },
  cardFecha: { color: '#94a3b8', fontSize: 12, marginTop: 8 },
});