import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GlassBlock } from '../../components/GlassBlock';

// Import content
import triviaData from '../../assets/data/trivia.json';
import glossaryData from '../../assets/data/glossary.json';

const QUIZ_STORE_KEY = '@learn_quiz_state';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Flatten trivia across all categories
const ALL_TRIVIA: { fact: string; category: string }[] = [];
for (const [category, facts] of Object.entries(triviaData)) {
    for (const fact of facts) {
        ALL_TRIVIA.push({ fact, category });
    }
}

// Category emoji map
const CATEGORY_EMOJI: Record<string, string> = {
    astronomy: '🌌',
    meteorology: '🌪️',
    geology: '🌋',
    oceanography: '🌊',
    agriculture: '🌾',
};

// Generate simple quiz questions from trivia
const generateQuiz = (dayIndex: number) => {
    const idx = (dayIndex * 7) % ALL_TRIVIA.length;
    const correctTrivia = ALL_TRIVIA[idx];
    
    // Pick 3 random wrong categories
    const categories = Object.keys(triviaData);
    const correctCat = correctTrivia.category;
    const wrongCats = categories.filter(c => c !== correctCat);
    
    return {
        question: `Which field does this fact belong to?\n\n"${correctTrivia.fact.slice(0, 100)}..."`,
        options: [
            correctCat.charAt(0).toUpperCase() + correctCat.slice(1),
            ...wrongCats.slice(0, 3).map(c => c.charAt(0).toUpperCase() + c.slice(1)),
        ].sort(() => Math.random() - 0.5),
        correctAnswer: correctCat.charAt(0).toUpperCase() + correctCat.slice(1),
        explanation: correctTrivia.fact,
    };
};

interface QuizState {
    streak: number;
    points: number;
    lastAnsweredDay: number;
    lastCorrect: boolean | null;
}

export default function LearnScreen() {
    const [quizState, setQuizState] = useState<QuizState>({ streak: 0, points: 0, lastAnsweredDay: -1, lastCorrect: null });
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [expandedGlossary, setExpandedGlossary] = useState<string | null>(null);

    // Day-of-year for trivia rotation
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    const weekOfYear = Math.floor(dayOfYear / 7);
    
    const todayIndex = dayOfYear % ALL_TRIVIA.length;
    const todayTrivia = ALL_TRIVIA[todayIndex];

    // Second trivia from different category
    const bonusIndex = (todayIndex + 57) % ALL_TRIVIA.length;
    const bonusTrivia = ALL_TRIVIA[bonusIndex];

    const quiz = generateQuiz(dayOfYear);

    useEffect(() => {
        AsyncStorage.getItem(QUIZ_STORE_KEY).then(stored => {
            if (stored) setQuizState(JSON.parse(stored));
        });
    }, []);

    const handleQuizAnswer = async (answer: string) => {
        if (quizState.lastAnsweredDay === dayOfYear) return; // Already answered today
        setSelectedAnswer(answer);

        const isCorrect = answer === quiz.correctAnswer;
        const multiplier = quizState.streak >= 7 ? 3 : quizState.streak >= 3 ? 2 : 1;
        const pointsEarned = isCorrect ? 10 * multiplier : 0;

        const newState: QuizState = {
            streak: isCorrect ? quizState.streak + 1 : 0,
            points: quizState.points + pointsEarned,
            lastAnsweredDay: dayOfYear,
            lastCorrect: isCorrect,
        };
        setQuizState(newState);
        await AsyncStorage.setItem(QUIZ_STORE_KEY, JSON.stringify(newState));
    };

    const alreadyAnswered = quizState.lastAnsweredDay === dayOfYear;

    // Season spotlight
    const month = new Date().getMonth();
    const seasonContent = getSeasonSpotlight(month);

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.headerTitle}>📝 Discover</Text>

                {/* Today I Learned */}
                <GlassBlock style={styles.triviaCard}>
                    <Text style={styles.triviaLabel}>{CATEGORY_EMOJI[todayTrivia.category]} TODAY I LEARNED</Text>
                    <Text style={styles.triviaCategory}>{todayTrivia.category.toUpperCase()}</Text>
                    <Text style={styles.triviaText}>{todayTrivia.fact}</Text>
                </GlassBlock>

                {/* Bonus Trivia */}
                <GlassBlock style={styles.bonusCard}>
                    <Text style={styles.triviaLabel}>{CATEGORY_EMOJI[bonusTrivia.category]} DID YOU KNOW?</Text>
                    <Text style={styles.triviaCategory}>{bonusTrivia.category.toUpperCase()}</Text>
                    <Text style={styles.triviaText}>{bonusTrivia.fact}</Text>
                </GlassBlock>

                {/* Daily Quiz */}
                <GlassBlock style={styles.quizCard}>
                    <View style={styles.quizHeader}>
                        <Text style={styles.sectionTitle}>Daily Quiz</Text>
                        <View style={styles.statsRow}>
                            <Text style={styles.statBadge}>🔥 {quizState.streak}</Text>
                            <Text style={styles.statBadge}>⭐ {quizState.points}</Text>
                            {quizState.streak >= 3 && (
                                <Text style={styles.multiplier}>{quizState.streak >= 7 ? '3x' : '2x'}</Text>
                            )}
                        </View>
                    </View>
                    <Text style={styles.quizQuestion}>{quiz.question}</Text>
                    {quiz.options.map((option, i) => {
                        const isSelected = selectedAnswer === option || (alreadyAnswered && option === quiz.correctAnswer);
                        const isCorrect = option === quiz.correctAnswer;
                        const showResult = alreadyAnswered || selectedAnswer !== null;
                        
                        return (
                            <TouchableOpacity
                                key={i}
                                style={[
                                    styles.quizOption,
                                    showResult && isCorrect && styles.quizOptionCorrect,
                                    showResult && isSelected && !isCorrect && styles.quizOptionWrong,
                                ]}
                                onPress={() => handleQuizAnswer(option)}
                                disabled={alreadyAnswered}
                            >
                                <Text style={[
                                    styles.quizOptionText,
                                    showResult && isCorrect && { color: '#22c55e' },
                                    showResult && isSelected && !isCorrect && { color: '#ef4444' },
                                ]}>
                                    {option}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                    {alreadyAnswered && (
                        <Text style={styles.quizExplanation}>
                            {quizState.lastCorrect ? '✅ Correct!' : '❌ Not quite.'} Next quiz tomorrow.
                        </Text>
                    )}
                </GlassBlock>

                {/* Season Spotlight */}
                <GlassBlock style={styles.seasonCard}>
                    <Text style={styles.sectionTitle}>🗓 Season Spotlight</Text>
                    <Text style={styles.seasonTitle}>{seasonContent.title}</Text>
                    <Text style={styles.seasonText}>{seasonContent.content}</Text>
                </GlassBlock>

                {/* Glossary */}
                <Text style={[styles.sectionTitle, { marginLeft: 5, marginTop: 20, marginBottom: 15 }]}>📚 GLOSSARY</Text>
                {Object.entries(glossaryData).map(([key, scale]: [string, any]) => (
                    <TouchableOpacity
                        key={key}
                        onPress={() => setExpandedGlossary(expandedGlossary === key ? null : key)}
                    >
                        <GlassBlock style={expandedGlossary === key ? styles.glossaryExpanded : {}}>
                            <View style={styles.glossaryHeader}>
                                <Text style={styles.glossaryTitle}>{scale.title}</Text>
                                <Text style={styles.glossaryToggle}>{expandedGlossary === key ? '▼' : '▶'}</Text>
                            </View>
                            <Text style={styles.glossaryUsed}>Used in: {scale.used_in}</Text>
                            {expandedGlossary === key && (
                                <View style={styles.glossaryContent}>
                                    <Text style={styles.glossaryDesc}>{scale.description}</Text>
                                    {scale.levels.map((level: any, i: number) => (
                                        <View key={i} style={styles.glossaryLevel}>
                                            {level.color && (
                                                <View style={[styles.glossaryDot, { backgroundColor: level.color }]} />
                                            )}
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.glossaryLevelTitle}>
                                                    {level.level} — {level.label}
                                                </Text>
                                                <Text style={styles.glossaryLevelDesc}>{level.description}</Text>
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </GlassBlock>
                    </TouchableOpacity>
                ))}

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

function getSeasonSpotlight(month: number): { title: string; content: string } {
    const spotlights: Record<number, { title: string; content: string }> = {
        0: { title: "Quadrantids & Winter Skies", content: "January brings the Quadrantids meteor shower (peaking Jan 3-4). The winter sky in India offers the best views of Orion, Sirius, and the winter Milky Way. Cold, dry nights mean excellent seeing conditions." },
        1: { title: "Spring Equinox Approaches", content: "February is ideal for deep-sky photography. The Milky Way core starts rising in pre-dawn hours. Soil temperature monitoring begins for Rabi crop harvest planning." },
        2: { title: "Vernal Equinox", content: "March 20 marks the vernal equinox — day and night are nearly equal. The Messier Marathon is possible: observing all 110 Messier objects in one night." },
        3: { title: "Lyrids Meteor Shower", content: "The Lyrids peak around April 22 — one of the oldest known meteor showers, observed for 2,700 years. Pre-monsoon heat begins, and soil moisture monitoring becomes critical." },
        4: { title: "Pre-Monsoon Watch", content: "May brings peak summer and pre-monsoon thunderstorms. The Eta Aquariids meteor shower peaks May 5-6. Farmers prepare fields for Kharif sowing." },
        5: { title: "Monsoon Arrival", content: "June marks the Indian monsoon's arrival. Cloud cover increases dramatically but creates stunning lightning photography opportunities. Noctilucent clouds visible at high latitudes." },
        6: { title: "Monsoon Science", content: "July is peak monsoon. The Indian monsoon is the world's most powerful seasonal weather system, feeding 1.5 billion people. Soil moisture levels are critical for crop health monitoring." },
        7: { title: "Perseids Season", content: "The Perseids meteor shower (peaking Aug 12-13) is one of the best annual showers. However, monsoon clouds may interfere in India. Best viewed from high-altitude locations." },
        8: { title: "Autumn Equinox & Aurora Watch", content: "September's equinox means increased geomagnetic activity. Aurora probability rises as solar wind interacts more efficiently with Earth's magnetic field during equinoxes." },
        9: { title: "Orionids & Deep Sky Season", content: "October brings the Orionids (debris from Halley's Comet) and the start of India's best stargazing season. Post-monsoon skies are exceptionally clear." },
        10: { title: "Leonids & Harvest Astronomy", content: "The Leonids (Nov 17-18) can produce spectacular storms every 33 years. Rabi crop sowing season — soil temperature and frost risk monitoring intensifies." },
        11: { title: "Geminids — Best Meteor Shower", content: "The Geminids (Dec 13-14) are often the best meteor shower of the year, producing 120+ meteors per hour. Winter solstice brings the longest nights — maximum observation time." },
    };
    return spotlights[month] ?? { title: "Explore the Cosmos", content: "Every night offers something new in the sky above." };
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#050510' },
    scrollContent: { paddingBottom: 60, paddingTop: 100, paddingHorizontal: 15 },
    headerTitle: { fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 20, marginLeft: 5 },
    sectionTitle: { fontSize: 13, textTransform: 'uppercase', color: '#8888aa', letterSpacing: 2, marginBottom: 12 },
    // Trivia
    triviaCard: { borderColor: 'rgba(0, 255, 200, 0.2)', backgroundColor: 'rgba(10, 25, 40, 0.6)' },
    bonusCard: { borderColor: 'rgba(100, 100, 255, 0.2)', backgroundColor: 'rgba(15, 15, 40, 0.6)' },
    triviaLabel: { fontSize: 12, textTransform: 'uppercase', color: '#00ffcc', letterSpacing: 2, marginBottom: 4 },
    triviaCategory: { fontSize: 10, color: '#555577', letterSpacing: 3, marginBottom: 10 },
    triviaText: { fontSize: 17, color: '#e0e0ee', lineHeight: 26, fontStyle: 'italic' },
    // Quiz
    quizCard: { borderColor: 'rgba(255, 170, 0, 0.2)' },
    quizHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    statsRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    statBadge: { fontSize: 16, color: '#ffaa00', fontWeight: '700' },
    multiplier: { fontSize: 12, color: '#ff6600', fontWeight: '900', backgroundColor: 'rgba(255,102,0,0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    quizQuestion: { fontSize: 15, color: '#ddddee', lineHeight: 22, marginBottom: 15 },
    quizOption: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    quizOptionCorrect: { borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.08)' },
    quizOptionWrong: { borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.08)' },
    quizOptionText: { fontSize: 15, color: '#ccccdd', fontWeight: '600' },
    quizExplanation: { fontSize: 14, color: '#888899', marginTop: 10, fontStyle: 'italic' },
    // Season
    seasonCard: { borderColor: 'rgba(100, 200, 255, 0.15)' },
    seasonTitle: { fontSize: 18, color: '#ffffff', fontWeight: '700', marginBottom: 8 },
    seasonText: { fontSize: 14, color: '#bbbbcc', lineHeight: 22 },
    // Glossary
    glossaryExpanded: { borderColor: 'rgba(0, 210, 255, 0.3)' },
    glossaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    glossaryTitle: { fontSize: 17, color: '#ffffff', fontWeight: '700' },
    glossaryToggle: { fontSize: 14, color: '#555577' },
    glossaryUsed: { fontSize: 12, color: '#555577', marginTop: 4 },
    glossaryContent: { marginTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', paddingTop: 14 },
    glossaryDesc: { fontSize: 14, color: '#aaaabc', lineHeight: 20, marginBottom: 14 },
    glossaryLevel: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10, gap: 10 },
    glossaryDot: { width: 12, height: 12, borderRadius: 6, marginTop: 3 },
    glossaryLevelTitle: { fontSize: 14, color: '#ffffff', fontWeight: '600' },
    glossaryLevelDesc: { fontSize: 13, color: '#888899', lineHeight: 18 },
});
