document.addEventListener('DOMContentLoaded', async () => {
  const loadingEl = document.getElementById('loading');
  const errorEl = document.getElementById('error-message');
  
  // Tabs
  const tabHome = document.getElementById('tab-home');
  const tabManage = document.getElementById('tab-manage');
  const viewHome = document.getElementById('view-home');
  const viewManage = document.getElementById('view-manage');

  // Home view elements
  const moodSection = document.querySelector('.mood-section');
  const moodContainer = document.getElementById('mood-buttons-container');
  const resultSection = document.getElementById('result-section');
  const resetBtn = document.getElementById('reset-btn');
  const resultMenu = document.querySelector('.result-menu');
  const resultIngredient = document.querySelector('.result-ingredient');
  const resultRecipe = document.querySelector('.result-recipe');
  const resultMessage = document.querySelector('.result-message');

  // Manage view elements
  const tbody = document.getElementById('ingredients-tbody');
  const addBtn = document.getElementById('add-ingredient-btn');

  let csvData = [];

  // Tab Switching
  tabHome.addEventListener('click', () => {
    tabHome.classList.add('active');
    tabManage.classList.remove('active');
    viewHome.classList.remove('hidden');
    viewManage.classList.add('hidden');
    renderMoodButtons();
  });

  tabManage.addEventListener('click', () => {
    tabManage.classList.add('active');
    tabHome.classList.remove('active');
    viewManage.classList.remove('hidden');
    viewHome.classList.add('hidden');
    renderTable();
  });

  // 데이터 로드 (웹 버전: localStorage 우선, 없으면 ingredients.csv fetch)
  async function loadData() {
    loadingEl.classList.remove('hidden');
    errorEl.classList.add('hidden');

    try {
      const savedData = localStorage.getItem('cafeData');
      if (savedData) {
        csvData = JSON.parse(savedData);
        finishLoading();
      } else {
        // 최초 로드 시 CSV 파일 가져오기
        const response = await fetch('ingredients.csv');
        if (!response.ok) throw new Error('네트워크 응답에 문제가 있습니다.');
        
        const csvText = await response.text();
        
        Papa.parse(csvText, {
          header: true,
          skipEmptyLines: true,
          complete: function(results) {
            if(results.errors && results.errors.length > 0) {
               console.error("CSV 파싱 에러:", results.errors);
            }
            csvData = results.data;
            // 로컬 스토리지에 초기 데이터 저장
            localStorage.setItem('cafeData', JSON.stringify(csvData));
            finishLoading();
          },
          error: function(err) {
            throw err;
          }
        });
      }
    } catch (err) {
      loadingEl.classList.add('hidden');
      errorEl.textContent = '데이터를 불러오는데 실패했습니다: ' + err.message;
      errorEl.classList.remove('hidden');
    }
  }

  function finishLoading() {
    loadingEl.classList.add('hidden');
    renderMoodButtons();
    if (!viewManage.classList.contains('hidden')) {
      renderTable();
    }
  }

  // 데이터 저장 (웹 버전: localStorage)
  function saveData() {
    try {
      localStorage.setItem('cafeData', JSON.stringify(csvData));
    } catch (err) {
      errorEl.textContent = '저장에 실패했습니다: ' + err.message;
      errorEl.classList.remove('hidden');
    }
  }

  // --- Home View Logic ---

  function renderMoodButtons() {
    moodContainer.innerHTML = '';
    const moods = [...new Set(csvData.map(item => item['기분 키워드']).filter(Boolean))];

    if (moods.length === 0) {
      moodContainer.innerHTML = '<p>등록된 기분 키워드가 없습니다. 재료 관리 탭에서 추가해주세요.</p>';
      return;
    }

    moods.forEach(mood => {
      const btn = document.createElement('button');
      btn.className = 'mood-btn';
      btn.textContent = mood;
      btn.addEventListener('click', () => handleMoodSelect(mood));
      moodContainer.appendChild(btn);
    });
  }

  function handleMoodSelect(selectedMood) {
    const matchedRecipes = csvData.filter(item => item['기분 키워드'] === selectedMood);
    if (matchedRecipes.length === 0) return;

    const randomRecipe = matchedRecipes[Math.floor(Math.random() * matchedRecipes.length)];

    resultMenu.textContent = randomRecipe['카페 메뉴 종류'];
    resultIngredient.textContent = `주재료: ${randomRecipe['재료명']} (${randomRecipe['재료 분류']})`;
    resultRecipe.textContent = `👩‍🍳 레시피: ${randomRecipe['제조 방법'] || '비밀 레시피입니다.'}`;
    resultMessage.textContent = `"${randomRecipe['힐링 메시지']}"`;

    moodSection.classList.add('hidden');
    resultSection.classList.remove('hidden');
  }

  resetBtn.addEventListener('click', () => {
    resultSection.classList.add('hidden');
    moodSection.classList.remove('hidden');
  });

  // --- Manage View Logic ---

  function renderTable() {
    tbody.innerHTML = '';
    csvData.forEach((row, index) => {
      const tr = document.createElement('tr');
      
      const fields = ['재료 분류', '재료명', '카페 메뉴 종류', '기분 키워드', '힐링 메시지', '제조 방법'];
      fields.forEach(field => {
        const td = document.createElement('td');
        td.textContent = row[field] || '';
        tr.appendChild(td);
      });

      const actionTd = document.createElement('td');
      
      const editBtn = document.createElement('button');
      editBtn.className = 'action-btn';
      editBtn.textContent = '수정';
      editBtn.onclick = () => editRow(index, tr);

      const delBtn = document.createElement('button');
      delBtn.className = 'action-btn delete';
      delBtn.textContent = '삭제';
      delBtn.onclick = () => {
        if (confirm('정말로 이 레시피를 삭제하시겠습니까?')) {
          csvData.splice(index, 1);
          saveData();
          renderTable();
        }
      };

      actionTd.appendChild(editBtn);
      actionTd.appendChild(delBtn);
      tr.appendChild(actionTd);

      tbody.appendChild(tr);
    });
  }

  function editRow(index, tr) {
    const row = csvData[index];
    tr.innerHTML = '';

    const fields = ['재료 분류', '재료명', '카페 메뉴 종류', '기분 키워드', '힐링 메시지', '제조 방법'];
    const inputs = {};

    fields.forEach(field => {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'editable-input';
      input.value = row[field] || '';
      inputs[field] = input;
      td.appendChild(input);
      tr.appendChild(td);
    });

    const actionTd = document.createElement('td');
    const saveBtn = document.createElement('button');
    saveBtn.className = 'action-btn';
    saveBtn.textContent = '저장';
    saveBtn.onclick = () => {
      fields.forEach(field => {
        csvData[index][field] = inputs[field].value;
      });
      saveData();
      renderTable();
    };

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'action-btn delete';
    cancelBtn.textContent = '취소';
    cancelBtn.onclick = () => renderTable();

    actionTd.appendChild(saveBtn);
    actionTd.appendChild(cancelBtn);
    tr.appendChild(actionTd);
  }

  addBtn.addEventListener('click', () => {
    // 빈 행 추가
    csvData.unshift({
      '재료 분류': '',
      '재료명': '',
      '카페 메뉴 종류': '',
      '기분 키워드': '',
      '힐링 메시지': '',
      '제조 방법': ''
    });
    renderTable();
    const firstTr = tbody.firstChild;
    editRow(0, firstTr);
  });

  // 초기 데이터 로드
  loadData();
});
