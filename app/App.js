import { useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import PantallaAcceso from './PantallaAcceso';
import PantallaCalendario from './PantallaCalendario';
import { api } from './Api';

const Tab = createBottomTabNavigator();
const icono = (emoji) => () => <Text>{emoji}</Text>;

export default function App() {
    const [usuario, setUsuario] = useState(null);

    async function salir() {
        try {
            await api('/auth/logout', { metodo: 'POST', token: usuario.token });
        } catch {
            // Aunque falle el servidor, se cierra la sesión en el móvil
        }
        setUsuario(null);
    }

    if (!usuario) return <PantallaAcceso alEntrar={setUsuario} />;

    return (
        <NavigationContainer>
            <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#000' }}>
                <Tab.Screen name="Calendario" options={{ tabBarIcon: icono('📅') }}>
                    {() => <PantallaCalendario usuario={usuario} />}
                </Tab.Screen>
                <Tab.Screen name="Cuenta" options={{ tabBarIcon: icono('👤') }}>
                    {() => (
                        <View style={estilos.cuenta}>
                            <Text style={estilos.alias}>{usuario.alias}</Text>
                            <Button title="Cerrar sesión" color="#000" onPress={salir} />
                        </View>
                    )}
                </Tab.Screen>
            </Tab.Navigator>
        </NavigationContainer>
    );
}

const estilos = StyleSheet.create({
    cuenta: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
    alias: { fontSize: 28, fontWeight: '700' },
});