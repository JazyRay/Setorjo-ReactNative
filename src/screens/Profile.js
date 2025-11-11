import React from 'react';
import {View, Text, StyleSheet, ScrollView} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';

const ProfileScreen = ({route}) => {
  const {nasabah} = route.params;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Profile Nasabah</Text>
      <Icon name="user" size={100} color="#333" style={styles.userIcon} />
      <View style={styles.profileItem}>
        <Text style={styles.label}>Nama:</Text>
        <Text style={styles.value}>{nasabah.nama}</Text>
      </View>
      <View style={styles.profileItem}>
        <Text style={styles.label}>Poin:</Text>
        <Text style={styles.valueBlue}>{nasabah.poin}</Text>
      </View>
      <View style={styles.profileItem}>
        <Text style={styles.label}>No. Rekening:</Text>
        <Text style={styles.value}>{nasabah.noRekening}</Text>
      </View>
      <View style={styles.profileItem}>
        <Text style={styles.label}>Jenis Kelamin:</Text>
        <Text style={styles.value}>{nasabah.jenisKelamin}</Text>
      </View>
      <View style={styles.profileItem}>
        <Text style={styles.label}>Alamat:</Text>
        <Text style={styles.value}>{nasabah.alamat}</Text>
      </View>
      <View style={styles.profileItem}>
        <Text style={styles.label}>No. HP:</Text>
        <Text style={styles.value}>{nasabah.hp}</Text>
      </View>
      <View style={styles.profileItem}>
        <Text style={styles.label}>Kode (Password):</Text>
        <Text style={styles.value}>{nasabah.kode}</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  userIcon: {
    alignSelf: 'center',
    marginBottom: 20,
  },
  profileItem: {
    flexDirection: 'row',
    marginBottom: 15,
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 5,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.23,
    shadowRadius: 2.62,
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#555',
    flex: 1,
  },
  value: {
    fontSize: 18,
    color: '#333',
    flex: 2,
  },
  valueBlue: {
    fontSize: 18,
    color: 'blue',
    flex: 2,
  },
});

export default ProfileScreen;
