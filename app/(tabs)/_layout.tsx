import { Tabs } from 'expo-router';
import CustomTabBar from '@/components/ui/TabBar';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index"   options={{ title: 'Home'    }} />
      <Tabs.Screen name="money"   options={{ title: 'Money'   }} />
      <Tabs.Screen name="gym"     options={{ title: 'Gym'     }} />
      <Tabs.Screen name="food"    options={{ title: 'Food'    }} />
      <Tabs.Screen name="notes"   options={{ title: 'Notes'   }} />
      <Tabs.Screen name="goals"   options={{ title: 'Goals'   }} />
      <Tabs.Screen name="routine" options={{ title: 'Routine' }} />
    </Tabs>
  );
}
