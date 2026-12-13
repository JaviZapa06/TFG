import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet,
  Text, TextInput } from 'react-native';
import { api } from './Api';

const CAMPOS_REGISTRO = [
  ['nombre', 'Nombre'],
  ['apellido1', 'Primer apellido'],
  ['apellido2', 'Segundo apellido (opcional)'],
  ['alias', 'Alias'],
];
const CAMPOS_LOGIN = [['email', 'Email'], ['contrasena', 'Contraseña']];

export default function PantallaAcceso({ alEntrar }) {
  const [registro, setRegistro] = useState(false);
  const [datos, setDatos] = useState({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const campos = registro ? [...CAMPOS_REGISTRO, ...CAMPOS_LOGIN] : CAMPOS_LOGIN;

  async function enviar() {
    setError('');
    setCargando(true);
    try {
      if (registro) {
        await api('/auth/registro', { metodo: 'POST', datos });
      }
      const { email, contrasena } = datos;
      alEntrar(await api('/auth/login', { metodo: 'POST', datos: { email, contrasena } }));
    } catch (e) {
      setError(e.message);
      setCargando(false);
    }
  }

  return (
      <KeyboardAvoidingView style={estilos.fondo} behavior="padding">
        <ScrollView contentContainerStyle={estilos.contenido}
                    keyboardShouldPersistTaps="handled">
          <Text style={estilos.logo}><Text style={estilos.x}>X</Text>poly</Text>
          <Text style={estilos.tcg}>TCG</Text>

          {campos.map(([clave, etiqueta]) => (
              <TextInput
                  key={clave}
                  style={estilos.campo}
                  placeholder={etiqueta}
                  placeholderTextColor="#666"
                  value={datos[clave] ?? ''}
                  onChangeText={(valor) => setDatos({ ...datos, [clave]: valor })}
                  secureTextEntry={clave === 'contrasena'}
                  keyboardType={clave === 'email' ? 'email-address' : 'default'}
                  autoCapitalize={['email', 'contrasena', 'alias'].includes(clave) ? 'none' : 'words'}
              />
          ))}

          {error !== '' && <Text style={estilos.error}>{error}</Text>}

          <Pressable style={estilos.boton} onPress={enviar} disabled={cargando}>
            <Text style={estilos.textoBoton}>
              {cargando ? 'Un momento…' : registro ? 'Crear cuenta' : 'Entrar'}
            </Text>
          </Pressable>

          <Pressable onPress={() => { setRegistro(!registro); setError(''); }}
                     disabled={cargando}>
            <Text style={estilos.enlace}>
              {registro ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: '#fff' },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 28, paddingVertical: 56 },
  logo: { fontSize: 56, fontWeight: '900', textAlign: 'center', color: '#000' },
  x: { color: '#8c8c8c' },
  tcg: { textAlign: 'center', letterSpacing: 8, marginBottom: 32, color: '#000' },
  campo: { borderBottomWidth: 2, borderColor: '#8c8c8c', paddingVertical: 12,
    marginBottom: 12, fontSize: 16, color: '#000' },
  error: { color: '#b00020', marginBottom: 12 },
  boton: { backgroundColor: '#000', padding: 16, borderRadius: 6, marginTop: 12 },
  textoBoton: { color: '#fff', textAlign: 'center', fontWeight: '700', fontSize: 16 },
  enlace: { textAlign: 'center', padding: 16, color: '#000' },
});