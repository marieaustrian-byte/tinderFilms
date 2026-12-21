import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Swiper from 'react-native-deck-swiper';

const { width, height } = Dimensions.get('window');
const API_KEY = '47ec0d2045523df4cb64036bad89cabc';

export default function HomeScreen() {
  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<any[]>([]);
  const swiperRef = useRef<any>(null);
  const router = useRouter();

  useEffect(() => {
    loadFavorites();
    fetchMovies();
  }, []);

  const loadFavorites = async () => {
    try {
      const saved = await AsyncStorage.getItem('favorites');
      if (saved) {
        const parsed = JSON.parse(saved);
        const unique = parsed.filter((v: any, i: number, a: any[]) => a.findIndex(t => t.id === v.id) === i);
        setFavorites(unique);
        await AsyncStorage.setItem('favorites', JSON.stringify(unique));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const saveFavorite = async (movie: any) => {
    const alreadyExists = favorites.some((fav) => fav.id === movie.id);
    if (alreadyExists) return;

    const updated = [...favorites, movie];
    setFavorites(updated);
    await AsyncStorage.setItem('favorites', JSON.stringify(updated));
  };

  const fetchMovies = async () => {
    setLoading(true);
    try {
      const randomPage = Math.floor(Math.random() * 5) + 1;
      const response = await fetch(
        `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&language=ru-RU&page=${randomPage}`
      );
      const data = await response.json();
      if (data.results) {
        const formattedMovies = data.results.map((movie: any) => ({
          id: movie.id,
          title: movie.title,
          description: movie.overview || 'Описание отсутствует...',
          image: `https://image.tmdb.org/t/p/w780${movie.poster_path}`,
          rating: movie.vote_average,
        }));
        setMovies(formattedMovies);
      }
    } catch (error) {
      console.error('Ошибка загрузки фильмов:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={styles.loadingText}>Загружаем фильмы...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <TouchableOpacity 
          style={styles.favButton} 
          onPress={() => router.push('/favorites')}
        >
          <Text style={styles.favCount}>❤️ Избранное: {favorites.length} →</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.refreshButton} 
          onPress={() => fetchMovies()}
        >
          <Text style={styles.refreshText}>🔄 Обновить</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.swiperContainer}>
        {movies.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>Фильмы закончились 🎬</Text>
            <TouchableOpacity style={styles.reloadBtn} onPress={() => fetchMovies()}>
              <Text style={styles.reloadBtnText}>Загрузить еще</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Swiper
            ref={swiperRef}
            cards={movies}
            renderCard={(card) => {
              if (!card) return null;
              return (
                <View style={styles.cardWrapper}>
                  <ImageBackground source={{ uri: card.image }} style={styles.imageBackground} imageStyle={styles.imageStyle}>
                    <View style={styles.gradientOverlay}>
                      <Text style={styles.title}>{card.title}</Text>
                      <Text style={styles.rating}>⭐ {card.rating ? card.rating.toFixed(1) : 'Н/Д'}</Text>
                      <Text style={styles.description} numberOfLines={4}>
                        {card.description}
                      </Text>
                    </View>
                  </ImageBackground>
                </View>
              );
            }}
            onSwipedRight={(cardIndex) => {
              saveFavorite(movies[cardIndex]);
              setMovies((prev) => prev.filter((_, i) => i !== cardIndex));
            }}
            onSwipedLeft={(cardIndex) => {
              setMovies((prev) => prev.filter((_, i) => i !== cardIndex));
            }}
            cardIndex={0}
            backgroundColor={'#f0f0f0'}
            stackSize={3}
            verticalSwipe={false}
            cardVerticalMargin={0}
            cardHorizontalMargin={20}
          />
        )}
      </View>

      {movies.length > 0 && (
        <View style={styles.buttonsRow}>
          <TouchableOpacity 
            style={[styles.button, styles.buttonNo]} 
            onPress={() => swiperRef.current?.swipeLeft()}
          >
            <Text style={styles.buttonText}>❌</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.button, styles.buttonYes]} 
            onPress={() => swiperRef.current?.swipeRight()}
          >
            <Text style={styles.buttonText}>❤️</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#333',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '90%',
    marginTop: 15,
    marginBottom: 5,
    alignSelf: 'center',
  },
  favButton: {
    padding: 10,
  },
  favCount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  refreshButton: {
    padding: 10,
  },
  refreshText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  swiperContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardWrapper: {
    width: Math.min(width * 0.85, 400), // <-- Ограничиваем ширину (макс 400px), чтобы на вебе не растягивало
    height: height * 0.7,
    backgroundColor: '#000',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  imageBackground: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  imageStyle: {
    borderRadius: 20,
    resizeMode: 'cover', // <-- Заполняет карточку, обрезая края
  },
  gradientOverlay: {
    backgroundColor: 'rgba(0,0,0,0.65)',
    padding: 15,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 5,
  },
  rating: {
    fontSize: 16,
    color: '#f5a623',
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    color: '#ddd',
    textAlign: 'center',
    lineHeight: 18,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '60%',
    marginBottom: 30,
    marginTop: 10,
    alignSelf: 'center',
  },
  button: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  buttonNo: {
    backgroundColor: '#ff4444',
  },
  buttonYes: {
    backgroundColor: '#44cc44',
  },
  buttonText: {
    fontSize: 30,
  },
  emptyText: {
    fontSize: 20,
    color: '#333',
    marginBottom: 20,
  },
  reloadBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 10,
  },
  reloadBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});