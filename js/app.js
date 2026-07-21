import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { 
  getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where 
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

// Configuração do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBo6Zunp4usMLmDsjBndlveV6bRvy_qWHw",
  authDomain: "projetocadastroalunos-205ff.firebaseapp.com",
  projectId: "projetocadastroalunos-205ff",
  storageBucket: "projetocadastroalunos-205ff.firebasestorage.app",
  messagingSenderId: "316001083059",
  appId: "1:316001083059:web:de47cf0741c339add09ac6"
};

// Inicialização da Instância do Firestore
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Mapeamento do DOM
const form = document.getElementById('student-form');
const inputId = document.getElementById('doc-id');
const inputRa = document.getElementById('ra');
const inputNome = document.getElementById('nome');
const inputMateria = document.getElementById('materia');
const inputNota = document.getElementById('nota');
const inputMedia = document.getElementById('media');
const fileInput = document.getElementById('file-input');
const photoPreview = document.getElementById('photo-preview');
const tableBody = document.getElementById('table-body');

const video = document.getElementById('video');
const btnCapture = document.getElementById('btn-capture');

let currentBase64Image = "";

// Imagem Padrão (SVG em Data-URI)
const DEFAULT_PREVIEW = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='120' viewBox='0 0 160 120'><rect width='100%' height='100%' fill='%23e2e8f0'/><text x='50%' y='50%' font-family='sans-serif' font-size='14' fill='%2364748b' text-anchor='middle' dy='.3em'>Sem Foto</text></svg>";

// Inicializador da Webcam
async function initWebcam() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
  } catch (err) {
    console.warn("Aviso: Câmera inacessível ou sem permissão.", err);
  }
}

// Redimensiona e converte imagem para Base64 leve
function processImageToBase64(source, width = 300, height = 225) {
  return new Promise((resolve) => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const ctx = tempCanvas.getContext('2d');
    
    if (source instanceof HTMLVideoElement || source instanceof HTMLImageElement) {
      ctx.drawImage(source, 0, 0, width, height);
      resolve(tempCanvas.toDataURL('image/jpeg', 0.7));
    } else if (source instanceof File) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(tempCanvas.toDataURL('image/jpeg', 0.7));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(source);
    } else {
      resolve("");
    }
  });
}

// Capturar Foto da Webcam
btnCapture.addEventListener('click', async () => {
  if (!video.srcObject) {
    alert("Câmera não está ativa!");
    return;
  }
  currentBase64Image = await processImageToBase64(video);
  photoPreview.src = currentBase64Image;
  fileInput.value = "";
});

// Alterar Preview ao Selecionar Arquivo Local
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (file) {
    currentBase64Image = await processImageToBase64(file);
    photoPreview.src = currentBase64Image;
  }
});

// C - Cadastrar
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const btnCadastrar = document.getElementById('btn-cadastrar');
  btnCadastrar.disabled = true;
  btnCadastrar.innerText = "Cadastrando...";

  try {
    await addDoc(collection(db, "alunos"), {
      ra: inputRa.value.trim(),
      nome: inputNome.value.trim(),
      materia: inputMateria.value.trim(),
      nota: parseFloat(inputNota.value),
      media: parseFloat(inputMedia.value),
      fotoUrl: currentBase64Image || DEFAULT_PREVIEW
    });

    alert("Aluno cadastrado com sucesso!");
    form.reset();
    resetPreview();
    carregarRelatorioGeral();
  } catch (error) {
    console.error("Erro ao cadastrar no Firestore:", error);
    alert("Erro ao cadastrar aluno: " + error.message);
  } finally {
    btnCadastrar.disabled = false;
    btnCadastrar.innerText = "Cadastrar";
  }
});

// R - Consultar por RA
document.getElementById('btn-consultar').addEventListener('click', async () => {
  const ra = inputRa.value.trim();
  if (!ra) return alert("Digite um RA válido para realizar a consulta.");

  try {
    const q = query(collection(db, "alunos"), where("ra", "==", ra));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      alert("Aluno não encontrado com esse RA.");
      return;
    }

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      inputId.value = docSnap.id;
      inputNome.value = data.nome;
      inputMateria.value = data.materia;
      inputNota.value = data.nota;
      inputMedia.value = data.media;
      currentBase64Image = data.fotoUrl || DEFAULT_PREVIEW;
      photoPreview.src = currentBase64Image;
    });
  } catch (error) {
    console.error("Erro ao consultar:", error);
    alert("Falha ao realizar consulta: " + error.message);
  }
});

// U - Alterar
document.getElementById('btn-alterar').addEventListener('click', async () => {
  const id = inputId.value;
  if (!id) return alert("Consulte um aluno antes de salvar as alterações!");

  try {
    const docRef = doc(db, "alunos", id);

    await updateDoc(docRef, {
      ra: inputRa.value.trim(),
      nome: inputNome.value.trim(),
      materia: inputMateria.value.trim(),
      nota: parseFloat(inputNota.value),
      media: parseFloat(inputMedia.value),
      fotoUrl: currentBase64Image || DEFAULT_PREVIEW
    });

    alert("Registro atualizado com sucesso!");
    form.reset();
    resetPreview();
    carregarRelatorioGeral();
  } catch (error) {
    console.error("Erro ao alterar:", error);
    alert("Erro ao alterar o registro: " + error.message);
  }
});

// Função auxiliar reutilizável para Deletar por ID
async function deletarAlunoPorId(id) {
  if (confirm("Tem certeza que deseja excluir este aluno?")) {
    try {
      await deleteDoc(doc(db, "alunos", id));
      alert("Registro excluído com sucesso!");
      form.reset();
      resetPreview();
      carregarRelatorioGeral();
    } catch (error) {
      console.error("Erro ao deletar:", error);
      alert("Erro ao deletar o registro: " + error.message);
    }
  }
}

// D - Deletar pelo formulário
document.getElementById('btn-deletar').addEventListener('click', () => {
  const id = inputId.value;
  if (!id) return alert("Consulte um aluno para poder deletá-lo!");
  deletarAlunoPorId(id);
});

// Exposição da função de deletar para uso na tabela
window.deletarRegistro = (id) => {
  deletarAlunoPorId(id);
};

// Relatório Geral (Tabela)
async function carregarRelatorioGeral() {
  tableBody.innerHTML = "";
  try {
    const querySnapshot = await getDocs(collection(db, "alunos"));
    
    querySnapshot.forEach((docSnap) => {
      const aluno = docSnap.data();
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><img src="${aluno.fotoUrl || DEFAULT_PREVIEW}" class="img-thumb"></td>
        <td>${aluno.ra}</td>
        <td>${aluno.nome}</td>
        <td>${aluno.materia}</td>
        <td>${aluno.nota}</td>
        <td>${aluno.media}</td>
        <td style="display: flex; gap: 6px;">
          <button type="button" class="btn-secondary btn-sm" onclick="selecionarParaEdicao('${docSnap.id}', '${aluno.ra}', '${aluno.nome}', '${aluno.materia}', ${aluno.nota}, ${aluno.media}', event)">Editar</button>
          <button type="button" class="btn-danger btn-sm" onclick="deletarRegistro('${docSnap.id}')">Excluir</button>
        </td>
      `;
      tableBody.appendChild(row);
    });
  } catch (error) {
    console.error("Erro ao carregar lista:", error);
  }
}

document.getElementById('btn-relatorio-geral').addEventListener('click', carregarRelatorioGeral);

window.selecionarParaEdicao = (id, ra, nome, materia, nota, media, evt) => {
  inputId.value = id;
  inputRa.value = ra;
  inputNome.value = nome;
  inputMateria.value = materia;
  inputNota.value = nota;
  inputMedia.value = media;
  
  if (evt && evt.target) {
    const tr = evt.target.closest('tr');
    if (tr) {
      const img = tr.querySelector('img');
      currentBase64Image = img ? img.src : DEFAULT_PREVIEW;
      photoPreview.src = currentBase64Image;
    }
  }
  
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

function resetPreview() {
  photoPreview.src = DEFAULT_PREVIEW;
  currentBase64Image = "";
  inputId.value = "";
  fileInput.value = "";
}

// Limpar Formulário
document.getElementById('btn-limpar').addEventListener('click', () => {
  resetPreview();
});

// Inicializações da página
initWebcam();
carregarRelatorioGeral();