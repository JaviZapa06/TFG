import { useEffect, useState } from 'react';
import { Alert, Button, FlatList, Image, Pressable, StyleSheet, Text,
    TextInput, View } from 'react-native';
import { api } from './Api';

const VACIO = { nombre: '', precio: '', cantidad: '', imagenUrl: '', idTcg: null };
const euros = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`;

function Chips({ juegos, activo, alPulsar }) {
    return (
        <View style={estilos.chips}>
            {juegos.map((j) => (
                <Pressable key={j.id} onPress={() => alPulsar(j.id)}
                           style={[estilos.chip, activo(j.id) && estilos.elegido]}>
                    <Text style={activo(j.id) && estilos.textoElegido}>{j.nombre}</Text>
                </Pressable>
            ))}
        </View>
    );
}

export default function PantallaCatalogo({ usuario }) {
    const { token } = usuario;
    const [juegos, setJuegos] = useState([]);
    const [mios, setMios] = useState([]);
    const [productos, setProductos] = useState([]);
    const [reservas, setReservas] = useState([]);
    const [unidades, setUnidades] = useState({});
    const [form, setForm] = useState(VACIO);
    const [cargando, setCargando] = useState(false);

    // Ejecuta una acción, recarga los datos y muestra los errores
    async function hacer(accion) {
        setCargando(true);
        try {
            if (accion) await accion();
            setJuegos(await api('/tcg'));
            setMios(await api('/tcg/mios', { token }));
            setProductos(await api('/productos', { token }));
            setReservas(await api('/reservas', { token }));
        } catch (e) {
            Alert.alert('Aviso', e.message);
        }
        setCargando(false);
    }

    useEffect(() => { hacer(); }, []);

    const alternar = (id) => hacer(() => api('/tcg/mios', {
        metodo: 'PUT', token,
        datos: mios.includes(id) ? mios.filter((x) => x !== id) : [...mios, id],
    }));

    const crear = () => hacer(async () => {
        await api('/productos', {
            metodo: 'POST', token,
            datos: { ...form, precio: form.precio.replace(',', '.') },
        });
        setForm(VACIO);
    });

    function reservar(p) {
        const cantidad = Number(unidades[p.id] ?? 1);
        if (!Number.isInteger(cantidad) || cantidad < 1) {
            return Alert.alert('Aviso', 'Cantidad no válida');
        }
        Alert.alert('Confirmar reserva', `${cantidad} x ${p.nombre}`, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Reservar', onPress: () => hacer(() => api(`/productos/${p.id}/reserva`, {
                    metodo: 'POST', token, datos: { cantidad },
                })) },
        ]);
    }

    const campo = (clave, etiqueta, teclado = 'default') => (
        <TextInput style={estilos.campo} placeholder={etiqueta} placeholderTextColor="#666"
                   keyboardType={teclado} autoCapitalize={clave === 'imagenUrl' ? 'none' : 'sentences'}
                   value={form[clave]} onChangeText={(v) => setForm({ ...form, [clave]: v })} />
    );

    const cabecera = (
        <View>
            {usuario.vista === 'administrador' && (
                <View>
                    <Text style={estilos.titulo}>Nuevo producto</Text>
                    {campo('nombre', 'Nombre')}
                    {campo('precio', 'Precio', 'decimal-pad')}
                    {campo('cantidad', 'Stock', 'number-pad')}
                    {campo('imagenUrl', 'URL de la imagen (opcional)', 'url')}
                    <Chips juegos={juegos} activo={(id) => form.idTcg === id}
                           alPulsar={(id) => setForm({ ...form, idTcg: id })} />
                    <Button title="Añadir producto" color="#000" onPress={crear} />
                </View>
            )}
            <Text style={estilos.titulo}>Mis juegos</Text>
            <Chips juegos={juegos} activo={(id) => mios.includes(id)} alPulsar={alternar} />
        </View>
    );

    return (
        <FlatList
            data={productos}
            keyExtractor={(p) => String(p.id)}
            refreshing={cargando}
            onRefresh={() => hacer()}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={estilos.lista}
            ListHeaderComponent={cabecera}
            ListEmptyComponent={<Text>No hay productos de tus juegos.</Text>}
            renderItem={({ item }) => (
                <View style={estilos.producto}>
                    {item.imagenUrl && (
                        <Image source={{ uri: item.imagenUrl }} style={estilos.imagen} resizeMode="contain" />
                    )}
                    <Text style={estilos.titulo}>{item.nombre}</Text>
                    <Text>{item.tcg}, {euros(item.precio)}, stock: {item.cantidad}</Text>
                    {item.cantidad > 0 && (
                        <View style={estilos.fila}>
                            <TextInput style={estilos.unidades} keyboardType="number-pad"
                                       value={unidades[item.id] ?? '1'}
                                       onChangeText={(v) => setUnidades({ ...unidades, [item.id]: v })} />
                            <Button title="Reservar" color="#000" onPress={() => reservar(item)} />
                        </View>
                    )}
                </View>
            )}
            ListFooterComponent={
                <View>
                    <Text style={estilos.titulo}>Mis reservas</Text>
                    {reservas.map((r) => (
                        <Text key={r.id}>
                            {r.cantidad} x {r.nombre}, {euros(r.precioFinal)} ({r.pagado ? 'pagado' : 'pendiente'})
                        </Text>
                    ))}
                </View>
            }
        />
    );
}

const estilos = StyleSheet.create({
    lista: { padding: 20 },
    titulo: { fontSize: 18, fontWeight: '700', marginTop: 12 },
    campo: { borderBottomWidth: 2, borderColor: '#8c8c8c', paddingVertical: 8, marginBottom: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
    chip: { borderWidth: 1, borderColor: '#8c8c8c', borderRadius: 6, padding: 8 },
    elegido: { backgroundColor: '#000' },
    textoElegido: { color: '#fff' },
    producto: { borderBottomWidth: 1, borderColor: '#ddd', paddingBottom: 12 },
    imagen: { height: 140, marginTop: 8 },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
    unidades: { borderWidth: 1, borderColor: '#8c8c8c', width: 60, padding: 8, textAlign: 'center' },
});