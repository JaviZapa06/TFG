import {Button, StyleSheet, Text, View} from 'react-native';
import {useState} from "react";
import PantallaAcceso from "./PantallaAcceso";
import {api} from "./Api";

export default function App() {
  const [usuario, setUsuario] = useState(null);

  async function salir() {
    try {
      await api('/auth/logout', {metodo: 'POST', token: usuario.token});
    } catch {}
    setUsuario(null);
  }

  if (!usuario) return <PantallaAcceso alEntrar = {setUsuario} />;

  return (
      <View style={estilos.fondo}>
        <Text style={estilos.saludo}>Hola, {usuario.alias}</Text>
        <Text style={estilos.rol}>Has entrado como {usuario.vista}</Text>
        <Button title="Cerrar sesión" color="#000" onPress={salir} />
      </View>
  );
}

const estilos = StyleSheet.create({
  fondo: {flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fff"},
  saludo: {fontSize: 28, fontWeight: "700", color: "#000"},
  rol: {marginVertical: "16", color: "#555" },
});
