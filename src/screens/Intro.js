import React, {useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import LottieView from 'lottie-react-native';
import {useNavigation} from '@react-navigation/native';

const {width, height} = Dimensions.get('window');

const IntroScreen = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation();

  const slides = [
    {
      key: '1',
      title: 'Selamat Datang di SetorJo',
      description: 'Aplikasi Bank Sampah Digital Modern',
      animation: require('../../assets/animations/welcome.json'),
      bgColor: '#f8f9fa',
    },
    {
      key: '2',
      title: 'Tukar Sampah Jadi Poin',
      description: 'Setor sampah dan dapatkan poin yang bisa ditukar hadiah',
      animation: require('../../assets/animations/recycle.json'),
      bgColor: '#e3f2fd',
    },
    {
      key: '3',
      title: 'Kelola dengan Mudah',
      description: 'Pantau riwayat transaksi dan poin Anda kapan saja',
      animation: require('../../assets/animations/dashboard.json'),
      bgColor: '#e8f5e9',
    },
  ];

  const handleScroll = Animated.event(
    [{nativeEvent: {contentOffset: {x: scrollX}}}],
    {useNativeDriver: false},
  );

  const handleStart = () => {
    navigation.navigate('Login');
  };

  const renderPagination = () => {
    return (
      <View style={styles.pagination}>
        {slides.map((_, index) => {
          const inputRange = [
            (index - 1) * width,
            index * width,
            (index + 1) * width,
          ];
          const dotWidth = scrollX.interpolate({
            inputRange,
            outputRange: [8, 16, 8],
            extrapolate: 'clamp',
          });
          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp',
          });

          return (
            <Animated.View
              key={`dot-${index}`}
              style={[
                styles.dot,
                {width: dotWidth, opacity},
                currentIndex === index && styles.activeDot,
              ]}
            />
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={e => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(newIndex);
        }}>
        {slides.map((slide, index) => (
          <View
            key={slide.key}
            style={[styles.slide, {backgroundColor: slide.bgColor}]}>
            <View style={styles.animationContainer}>
              <LottieView
                source={slide.animation}
                autoPlay
                loop
                style={styles.animation}
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.title}>{slide.title}</Text>
              <Text style={styles.description}>{slide.description}</Text>
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      {renderPagination()}

      {currentIndex === slides.length - 1 && (
        <TouchableOpacity style={styles.button} onPress={handleStart}>
          <Text style={styles.buttonText}>Mulai Sekarang</Text>
        </TouchableOpacity>
      )}

      {currentIndex < slides.length - 1 && (
        <TouchableOpacity
          style={styles.skipButton}
          onPress={() => {
            navigation.navigate('Login');
          }}>
          <Text style={styles.skipText}>Lewati</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  slide: {
    width,
    height,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  animationContainer: {
    width: width * 0.8,
    height: width * 0.8,
  },
  animation: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    marginTop: 40,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 15,
  },
  description: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  pagination: {
    position: 'absolute',
    bottom: height * 0.15,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3498db',
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: '#2c3e50',
  },
  button: {
    position: 'absolute',
    bottom: height * 0.1,
    alignSelf: 'center',
    backgroundColor: '#2c3e50',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  skipButton: {
    position: 'absolute',
    top: 50,
    right: 30,
  },
  skipText: {
    color: '#7f8c8d',
    fontSize: 16,
  },
});

export default IntroScreen;
