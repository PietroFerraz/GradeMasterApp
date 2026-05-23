import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ScrollView, Alert, Modal, SafeAreaView, KeyboardAvoidingView, Platform 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- CORES E ESTILO ---
const COLORS = {
  background: '#121212',
  card: '#1E1E1E',
  text: '#FFFFFF',
  textSecondary: '#B0B0B0',
  primary: '#6C5CE7', // Roxo moderno
  green: '#00B894',
  yellow: '#FDCB6E',
  red: '#FF7675',
  inputBg: '#2D2D2D'
};

export default function App() {
  // Estados de Navegação e Dados
  const [screen, setScreen] = useState('LOGIN'); // LOGIN, REGISTER, DASHBOARD
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  
  // Estados do Dashboard
  const [grades, setGrades] = useState([]);
  const [subjectName, setSubjectName] = useState('');
  const [gradeValue, setGradeValue] = useState('');
  const [targetAverage, setTargetAverage] = useState('6.0');

  // --- BANCO DE DADOS (AsyncStorage) ---
  
  // Carregar dados ao iniciar
  useEffect(() => {
    loadStoredData();
  }, []);

  // Salvar dados sempre que mudar
  useEffect(() => {
    if (currentUser) {
      saveStoredData();
    }
  }, [grades, targetAverage]);

  const loadStoredData = async () => {
    try {
      const userStr = await AsyncStorage.getItem('currentUser');
      if (userStr) {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
        const userGrades = await AsyncStorage.getItem(`grades_${user.email}`);
        setGrades(userGrades ? JSON.parse(userGrades) : []);
        const userTarget = await AsyncStorage.getItem(`target_${user.email}`);
        setTargetAverage(userTarget || '6.0');
        setScreen('DASHBOARD');
      }
    } catch (e) { console.log("Erro ao carregar"); }
  };

  const saveStoredData = async () => {
    if (currentUser) {
      await AsyncStorage.setItem(`grades_${currentUser.email}`, JSON.stringify(grades));
      await AsyncStorage.setItem(`target_${currentUser.email}`, targetAverage);
    }
  };

  // --- LÓGICA DE AUTENTICAÇÃO ---

  const handleRegister = async () => {
    if (!email || !password) return Alert.alert('Erro', 'Preencha todos os campos.');
    const existing = await AsyncStorage.getItem(`user_${email}`);
    if (existing) return Alert.alert('Erro', 'Este e-mail já está cadastrado.');
    
    await AsyncStorage.setItem(`user_${email}`, JSON.stringify({ email, password }));
    Alert.alert('Sucesso', 'Conta criada! Faça login.');
    setScreen('LOGIN');
  };

  const handleLogin = async () => {
    const stored = await AsyncStorage.getItem(`user_${email}`);
    if (!stored) return Alert.alert('Erro', 'Usuário não encontrado.');
    const user = JSON.parse(stored);
    if (user.password !== password) return Alert.alert('Erro', 'Senha incorreta.');
    
    setCurrentUser(user);
    await AsyncStorage.setItem('currentUser', JSON.stringify(user));
    // Carrega notas específicas desse usuário
    const userGrades = await AsyncStorage.getItem(`grades_${email}`);
    setGrades(userGrades ? JSON.parse(userGrades) : []);
    setScreen('DASHBOARD');
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('currentUser');
    setCurrentUser(null);
    setGrades([]);
    setScreen('LOGIN');
  };

  // --- LÓGICA DE NOTAS ---

  const addGrade = () => {
    if (!subjectName || !gradeValue) return Alert.alert('Atenção', 'Preencha a matéria e a nota.');
    if (parseFloat(gradeValue) < 0 || parseFloat(gradeValue) > 10) return Alert.alert('Erro', 'Nota deve ser entre 0 e 10.');

    const newGrade = {
      id: Date.now().toString(),
      subject: subjectName,
      value: parseFloat(gradeValue)
    };
    setGrades([...grades, newGrade]);
    setSubjectName('');
    setGradeValue('');
  };

  const removeGrade = (id) => {
    const updated = grades.filter(g => g.id !== id);
    setGrades(updated);
  };

  // --- CÁLCULO DE STATUS E CORES ---
  
  const getAverage = () => {
    if (grades.length === 0) return 0;
    const sum = grades.reduce((acc, curr) => acc + curr.value, 0);
    return sum / grades.length;
  };

  const getStatusColor = (grade) => {
    const target = parseFloat(targetAverage);
    if (grade >= target) return COLORS.green; // Verde
    if (grade >= target - 2) return COLORS.yellow; // Amarelo (quase)
    return COLORS.red; // Vermelho (ruim)
  };

  const getStatusText = (grade) => {
    const target = parseFloat(targetAverage);
    if (grade >= target) return "🌟 Na Meta";
    if (grade >= target - 2) return "⚠️ Atenção";
    return "🚨 Risco";
  };

  // --- RENDERIZAÇÃO DAS TELAS ---

  if (screen === 'LOGIN') return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      <Text style={styles.title}> GradeMaster</Text>
      <TextInput style={styles.input} placeholder="E-mail" value={email} onChangeText={setEmail} placeholderTextColor="#666" />
      <TextInput style={styles.input} placeholder="Senha" secureTextEntry value={password} onChangeText={setPassword} placeholderTextColor="#666" />
      <TouchableOpacity style={styles.button} onPress={handleLogin}><Text style={styles.btnText}>ENTRAR</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => setScreen('REGISTER')}><Text style={styles.linkText}>Não tem conta? Cadastre-se</Text></TouchableOpacity>
    </KeyboardAvoidingView>
  );

  if (screen === 'REGISTER') return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      <Text style={styles.title}>Criar Conta</Text>
      <TextInput style={styles.input} placeholder="E-mail" value={email} onChangeText={setEmail} placeholderTextColor="#666" />
      <TextInput style={styles.input} placeholder="Senha" secureTextEntry value={password} onChangeText={setPassword} placeholderTextColor="#666" />
      <TouchableOpacity style={styles.button} onPress={handleRegister}><Text style={styles.btnText}>CADASTRAR</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => setScreen('LOGIN')}><Text style={styles.linkText}>Voltar para Login</Text></TouchableOpacity>
    </KeyboardAvoidingView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.welcome}>Olá, {currentUser?.email}</Text>
          <TouchableOpacity onPress={handleLogout}><Text style={styles.logoutBtn}>Sair</Text></TouchableOpacity>
        </View>

        {/* CARD DE MÉDIA GERAL */}
        <View style={[styles.card, { borderColor: getStatusColor(getAverage()), borderWidth: 2 }]}>
          <Text style={styles.cardLabel}>Média Geral</Text>
          <Text style={[styles.bigNumber, { color: getStatusColor(getAverage()) }]}>{getAverage().toFixed(1)}</Text>
          <Text style={[styles.statusText, { color: getStatusColor(getAverage()) }]}>{getStatusText(getAverage())}</Text>
        </View>

        {/* CONFIGURAÇÃO DE META */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>🎯 Meta da Escola</Text>
          <View style={styles.row}>
            <TextInput style={styles.smallInput} value={targetAverage} onChangeText={setTargetAverage} keyboardType="numeric" />
            <Text style={{ color: '#fff', fontSize: 12 }}>Necessário</Text>
          </View>
        </View>

        {/* ADICIONAR NOTA */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>➕ Adicionar Nota</Text>
          <TextInput style={styles.input} placeholder="Nome da Matéria" value={subjectName} onChangeText={setSubjectName} placeholderTextColor="#666" />
          <View style={styles.row}>
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="Nota (0-10)" keyboardType="numeric" value={gradeValue} onChangeText={setGradeValue} placeholderTextColor="#666" />
            <TouchableOpacity style={styles.addButton} onPress={addGrade}><Text style={styles.btnText}>SALVAR</Text></TouchableOpacity>
          </View>
        </View>

        {/* LISTA DE NOTAS */}
        <Text style={styles.sectionTitle}>📚 Suas Notas</Text>
        {grades.map((g) => (
          <View key={g.id} style={styles.gradeRow}>
            <View>
              <Text style={styles.gradeSubject}>{g.subject}</Text>
              <Text style={[styles.gradeValue, { color: getStatusColor(g.value) }]}>{g.value.toFixed(1)}</Text>
            </View>
            <TouchableOpacity onPress={() => removeGrade(g.id)}>
              <Text style={styles.deleteBtn}>🗑️</Text>
            </TouchableOpacity>
          </View>
        ))}
        
        <View style={{ height: 50 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// --- ESTILOS (CSS NO JAVASCRIPT) ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  title: { fontSize: 32, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginTop: 100, marginBottom: 40 },
  input: { backgroundColor: COLORS.inputBg, padding: 15, borderRadius: 10, color: COLORS.text, marginBottom: 15, fontSize: 16 },
  smallInput: { backgroundColor: COLORS.inputBg, padding: 10, borderRadius: 8, color: COLORS.text, width: 60, textAlign: 'center', fontSize: 16, marginRight: 10 },
  button: { backgroundColor: COLORS.primary, padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 15 },
  addButton: { backgroundColor: COLORS.primary, padding: 15, borderRadius: 10, alignItems: 'center', justifyContent: 'center', height: 50 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  linkText: { color: COLORS.primary, textAlign: 'center', marginTop: 10, fontSize: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  welcome: { color: COLORS.textSecondary, fontSize: 16 },
  logoutBtn: { color: COLORS.red, fontWeight: 'bold' },
  card: { backgroundColor: COLORS.card, padding: 20, borderRadius: 15, marginBottom: 20 },
  cardLabel: { color: COLORS.textSecondary, fontSize: 14, textTransform: 'uppercase' },
  bigNumber: { fontSize: 48, fontWeight: 'bold', marginVertical: 10 },
  statusText: { fontWeight: 'bold', fontSize: 14 },
  cardTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gradeRow: { backgroundColor: COLORS.card, padding: 15, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  gradeSubject: { color: COLORS.text, fontSize: 16, fontWeight: 'bold' },
  gradeValue: { fontSize: 20, fontWeight: 'bold' },
  deleteBtn: { fontSize: 20 }
});