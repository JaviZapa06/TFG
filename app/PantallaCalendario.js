import { useEffect, useState } from 'react';
import { Button, FlatList, Linking, Pressable, StyleSheet, Text,
    TextInput, View } from 'react-native';
import { api } from './Api';

const VACIO = { nombre: '', dia: '', hora: '', enlaceRegistro: '', idTcg: null };

// "2026-12-20T17:00:00" -> "20/12/2026 a las 17:00"
function formatear(fecha) {
    const [dia, hora] = fecha.split('T');
    return `${dia.split('-').reverse().join('/')} a las ${hora.slice(0, 5)}`;
}

export default function PantallaCalendario({ usuario }) {
    const { token } = usuario;
    const esAdmin = usuario.vista === 'administrador';
    const [eventos, setEventos] = useState([]);
    const [juegos, setJuegos] = useState([]);
    const [form, setForm] = useState(VACIO);
    const [mensaje, setMensaje] = useState('');
    const [cargando, setCargando] = useState(false);

    async function cargar() {
        setCargando(true);
        try {
            setEventos(await api('/eventos', { token }));
            if (esAdmin) setJuegos(await api('/tcg'));
            setMensaje('');
        } catch (e) {
            setMensaje(e.message);
        }
        setCargando(false);
    }

    useEffect(() => { cargar(); }, []);

    async function crear() {
        const { dia, hora, ...resto } = form;
        try {
            await api('/eventos', {
                metodo: 'POST',
                token,
                datos: { ...resto, fecha: `${dia}T${hora}:00` },
            });
            setForm(VACIO);
            await cargar();
        } catch (e) {
            setMensaje(e.message);
        }
    }

    const campo = (clave, etiqueta) => (
        <TextInput
            style={estilos.campo}
            placeholder={etiqueta}
            placeholderTextColor="#666"
            autoCapitalize={clave === 'nombre' ? 'sentences' : 'none'}
            value={form[clave]}
            onChangeText={(valor) => setForm({ ...form, [clave]: valor })}
        />
    );

    const formulario = esAdmin && (
        <View style={estilos.formulario}>
            <Text style={estilos.titulo}>Nuevo evento</Text>
            {campo('nombre', 'Nombre')}
            {campo('dia', 'Fecha (AAAA-MM-DD)')}
            {campo('hora', 'Hora (HH:MM)')}
            {campo('enlaceRegistro', 'Enlace de registro (opcional)')}
            <View style={estilos.juegos}>
                {juegos.map((j) => (
                    <Pressable key={j.id} onPress={() => setForm({ ...form, idTcg: j.id })}
                               style={[estilos.juego, form.idTcg === j.id && estilos.elegido]}>
                        <Text style={form.idTcg === j.id && estilos.textoElegido}>{j.nombre}</Text>
                    </Pressable>
                ))}
            </View>
            <Button title="Añadir evento" color="#000" onPress={crear} />
        </View>
    );

    return (
        <FlatList
            data={eventos}
            keyExtractor={(e) => String(e.id)}
            refreshing={cargando}
            onRefresh={cargar}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={estilos.lista}
            ListHeaderComponent={
                <View>
                    {formulario}
                    {mensaje !== '' && <Text style={estilos.error}>{mensaje}</Text>}
                </View>
            }
            ListEmptyComponent={<Text>No hay eventos próximos.</Text>}
            renderItem={({ item }) => (
                <View style={estilos.evento}>
                    <Text style={estilos.titulo}>{item.nombre}</Text>
                    <Text>{item.tcg}</Text>
                    <Text>{formatear(item.fecha)}</Text>
                    {item.enlaceRegistro && (
                        <Text style={estilos.enlace}
                              onPress={() => Linking.openURL(item.enlaceRegistro)}>
                            Inscribirme
                        </Text>
                    )}
                </View>
            )}
        />
    );
}

const estilos = StyleSheet.create({
    lista: { padding: 20 },
    formulario: { marginBottom: 24 },
    titulo: { fontSize: 18, fontWeight: '700' },
    campo: { borderBottomWidth: 2, borderColor: '#8c8c8c', paddingVertical: 8, marginBottom: 8 },
    juegos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
    juego: { borderWidth: 1, borderColor: '#8c8c8c', borderRadius: 6, padding: 8 },
    elegido: { backgroundColor: '#000' },
    textoElegido: { color: '#fff' },
    error: { color: '#b00020', marginBottom: 12 },
    evento: { borderLeftWidth: 4, borderColor: '#000', paddingLeft: 12, marginBottom: 20, gap: 2 },
    enlace: { textDecorationLine: 'underline', paddingVertical: 8 },
});