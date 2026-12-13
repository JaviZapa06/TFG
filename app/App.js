import { useState } from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import PantallaAcceso from './PantallaAcceso';
import PantallaCalendario from './PantallaCalendario';
import PantallaCatalogo from './PantallaCatalogo';
import PantallaConfiguracion from './PantallaConfiguracion';
import { api } from './Api';

const Tab = createBottomTabNavigator();
const icono = (emoji) => () => <Text>{emoji}</Text>;

export default function App() {
    const [usuario, setUsuario] = useState(null);

    async function salir() {
        try {
            await api('/auth/logout', { metodo: 'POST', token: usuario.token });
        } catch {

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
                <Tab.Screen name="Catálogo" options={{ tabBarIcon: icono('🃏') }}>
                    {() => <PantallaCatalogo usuario={usuario} />}
                </Tab.Screen>
                <Tab.Screen name="Configuración" options={{ tabBarIcon: icono('⚙️') }}>
                    {() => (
                        <PantallaConfiguracion usuario={usuario} setUsuario={setUsuario} salir={salir} />
                    )}
                </Tab.Screen>
            </Tab.Navigator>
        </NavigationContainer>
    );
}