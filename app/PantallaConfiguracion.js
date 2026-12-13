import { useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { api } from './Api';

export default function PantallaConfiguracion({ usuario, setUsuario, salir }) {
    const { token } = usuario;
    const [alias, setAlias] = useState(usuario.alias);
    const [contrasena, setContrasena] = useState('');

    async function guardarAlias() {
        try {
            await api('/cuenta/alias', { metodo: 'PUT', token, datos: { alias } });
            setUsuario({ ...usuario, alias: alias.trim() });
            Alert.alert('Listo', 'Alias actualizado');
        } catch (e) {
            Alert.alert('Aviso', e.message);
        }
    }

    function confirmarBaja() {
        Alert.alert('Darme de baja',
            'Se borrará tu cuenta y tus reservas sin pagar. No se puede deshacer.', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Darme de baja', style: 'destructive', onPress: baja },
            ]);
    }

    async function baja() {
        try {
            await api('/cuenta/baja', { metodo: 'POST', token, datos: { contrasena } });
            setUsuario(null);
        } catch (e) {
            Alert.alert('Aviso', e.message);
        }
    }

    return (
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
            <Text style={estilos.titulo}>Alias</Text>
            <TextInput style={estilos.campo} value={alias} onChangeText={setAlias}
                       autoCapitalize="none" />
            <Button title="Guardar alias" color="#000" onPress={guardarAlias} />

            <Text style={estilos.titulo}>Sesión</Text>
            <Button title="Cerrar sesión" color="#000" onPress={salir} />

            <Text style={estilos.titulo}>Darme de baja</Text>
            <TextInput style={estilos.campo} placeholder="Tu contraseña" placeholderTextColor="#666"
                       secureTextEntry autoCapitalize="none" value={contrasena}
                       onChangeText={setContrasena} />
            <Button title="Eliminar mi cuenta" color="#000" disabled={contrasena === ''}
                    onPress={confirmarBaja} />
        </ScrollView>
    );
}

const estilos = StyleSheet.create({
    contenido: { padding: 20, gap: 8 },
    titulo: { fontSize: 18, fontWeight: '700', marginTop: 20 },
    campo: { borderBottomWidth: 2, borderColor: '#8c8c8c', paddingVertical: 8 },
});