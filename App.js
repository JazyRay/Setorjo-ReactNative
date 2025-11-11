import * as React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import SplashScreen from './src/screens/Splash';
import LoginScreen from './src/screens/Login';
import AddScreen from './src/screens/Add';
import ShowScreen from './src/screens/Show';
import ProfileScreen from './src/screens/Profile';
import ProfileNasabahScreen from './src/screens/ProfileNasabah';
import IntroScreen from './src/screens/Intro';
import NasabahScreen from './src/screens/Nasabah';
import AdminScreen from './src/screens/Admin';
import ExchangeScreen from './src/screens/Exchange';
import ApprovalScreen from './src/screens/Approval';
import DepositScreen from './src/screens/Deposit';
import HistoryScreen from './src/screens/History';
import HistoryNasabah from './src/screens/HistoryNasabah';
import HistoryPoint from './src/screens/HistoryPoint';
import ExchangeAdminScreen from './src/screens/ExchangeAdmin';
import ReportsScreen from './src/screens/Reports';
import InformationScreen from './src/screens/Information';
import NewsDetailScreen from './src/screens/NewsDetail';


const Stack = createNativeStackNavigator();

function RootStack() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{headerShown: false}}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Add" component={AddScreen} />
      <Stack.Screen name="Show" component={ShowScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="ProfileNasabah" component={ProfileNasabahScreen} />
      <Stack.Screen name="Intro" component={IntroScreen} />
      <Stack.Screen name="Nasabah" component={NasabahScreen} />
      <Stack.Screen name="Admin" component={AdminScreen} />
      <Stack.Screen name="Exchange" component={ExchangeScreen} />
      <Stack.Screen name="Approval" component={ApprovalScreen} />
      <Stack.Screen name="Deposit" component={DepositScreen} />
      <Stack.Screen name="History" component={HistoryScreen} />
      <Stack.Screen name="HistoryNasabah" component={HistoryNasabah} />
      <Stack.Screen name="HistoryPoin" component={HistoryPoint} />
      <Stack.Screen name="ExchangeAdmin" component={ExchangeAdminScreen} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
      <Stack.Screen name="Information" component={InformationScreen} />
      <Stack.Screen name="News" component={NewsDetailScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <RootStack />
    </NavigationContainer>
  );
}
