let questions = [];
let currentIndex = 0;
let score = 0;
let answered = false;

const DOMElements = {
    loading: document.getElementById('loading'),
    quizApp: document.getElementById('quizApp'),
    qNumberLabel: document.getElementById('qNumberLabel'),
    qTextLabel: document.getElementById('qTextLabel'),
    optionsContainer: document.getElementById('optionsContainer'),
    btnPrev: document.getElementById('btnPrev'),
    btnNext: document.getElementById('btnNext'),
    btnAI: document.getElementById('btnAI'),
    scoreLabel: document.getElementById('scoreLabel'),
    aiExplanationBlock: document.getElementById('aiExplanationBlock'),
    aiContentText: document.getElementById('aiContentText')
};

// 텍스트 내의 공백 섞인 단위 및 화학식을 HTML 첨자 태그로 파싱하는 함수
function filterText(text) {
    if(!text) return '';
    let res = text;
    res = res.replace(/&lt;sub&gt;/gi, '<sub>').replace(/&lt;\/sub&gt;/gi, '</sub>');
    res = res.replace(/&lt;sup&gt;/gi, '<sup>').replace(/&lt;\/sup&gt;/gi, '</sup>');
    
    // PDF 파싱 시 발생한 공백 포함 텍스트 대응 (예: Nm 3, C 3 H 8, CO 2)
    res = res.replace(/\bNm\s*3\b/g, 'Nm<sup>3</sup>');
    res = res.replace(/\bm\s*2\b/g, 'm<sup>2</sup>');
    res = res.replace(/\bm\s*3\b/g, 'm<sup>3</sup>');
    res = res.replace(/\bcm\s*2\b/g, 'cm<sup>2</sup>');
    res = res.replace(/\bcm\s*3\b/g, 'cm<sup>3</sup>');
    
    // C 3 H 8, CO 2, H 2 O, O 2 등의 흔한 화학식 띄어쓰기 대응
    res = res.replace(/\bC\s*3\s*H\s*8\b/g, 'C<sub>3</sub>H<sub>8</sub>');
    res = res.replace(/\bCO\s*2\b/g, 'CO<sub>2</sub>');
    res = res.replace(/\bO\s*2\b/g, 'O<sub>2</sub>');
    res = res.replace(/\bH\s*2\s*O\b/g, 'H<sub>2</sub>O');
    res = res.replace(/\bH\s*2\b/g, 'H<sub>2</sub>');
    res = res.replace(/\bNO\s*2\b/g, 'NO<sub>2</sub>');
    res = res.replace(/\bSO\s*2\b/g, 'SO<sub>2</sub>');
    
    // 유니코드 첨자 대응
    const subMap = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'};
    const supMap = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'};
    res = res.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, m => `<sub>${subMap[m]}</sub>`);
    res = res.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, m => `<sup>${supMap[m]}</sup>`);
    return res;
}

async function init() {
    try {
        // 백엔드 API에서 문제 데이터 가져오기
        const res = await fetch('/api/questions');
        questions = await res.json();
        
        if(questions && questions.length > 0) {
            DOMElements.loading.classList.add('hidden');
            DOMElements.quizApp.classList.remove('hidden');
            loadQuestion(0);
        } else {
            throw new Error("문제 데이터가 없습니다.");
        }
    } catch (e) {
        DOMElements.loading.innerHTML = `<p style="color:var(--error-color)">문제 데이터를 불러오는데 실패했습니다.<br>${e.message}</p>`;
    }
}

function loadQuestion(index) {
    if(index < 0 || index >= questions.length) return;
    
    currentIndex = index;
    answered = false;
    const q = questions[index];
    
    // UI 초기화 (filterText 적용)
    DOMElements.qNumberLabel.textContent = `문제 ${index + 1}/${questions.length}`;
    DOMElements.qTextLabel.innerHTML = filterText(q.question); // textContent -> innerHTML
    DOMElements.optionsContainer.innerHTML = '';
    DOMElements.aiExplanationBlock.classList.add('hidden');
    DOMElements.btnAI.classList.add('hidden');
    DOMElements.aiContentText.innerHTML = '해설을 불러오는 중입니다...';

    // 버튼 상태 업데이트
    DOMElements.btnPrev.disabled = (index === 0);
    DOMElements.btnNext.disabled = (index === questions.length - 1);

    // 보기 렌더링 (filterText 적용)
    q.options.forEach((opt, i) => {
        const optionNum = i + 1;
        const optHtml = `
            <div class="option-label" data-id="${optionNum}">
                <span style="display:inline-block; width:24px; font-weight:bold; color:var(--accent-color)">${optionNum}.</span>
                <span class="option-text">${filterText(opt)}</span>
            </div>
        `;
        DOMElements.optionsContainer.insertAdjacentHTML('beforeend', optHtml);
    });

    // 이벤트 리스너 추가
    document.querySelectorAll('.option-label').forEach(el => {
        el.addEventListener('click', () => handleOptionClick(el, q.answer));
    });
}

function handleOptionClick(selectedEl, correctAnswer) {
    if(answered) return;
    answered = true;

    const selectedIdx = parseInt(selectedEl.getAttribute('data-id'));
    const allOptions = document.querySelectorAll('.option-label');

    // UI 컬러 업데이트
    allOptions.forEach(el => {
        const id = parseInt(el.getAttribute('data-id'));
        if (id === correctAnswer) {
            el.classList.add('correct');
        } else if (id === selectedIdx && id !== correctAnswer) {
            el.classList.add('wrong');
        }
    });

    if (selectedIdx === correctAnswer) {
        score++;
        DOMElements.scoreLabel.textContent = `점수: ${score}`;
    }

    // AI 해설 버튼 노출
    DOMElements.btnAI.classList.remove('hidden');
}

// 이벤트 바인딩
DOMElements.btnPrev.addEventListener('click', () => loadQuestion(currentIndex - 1));
DOMElements.btnNext.addEventListener('click', () => loadQuestion(currentIndex + 1));

DOMElements.btnAI.addEventListener('click', async () => {
    // 이미 눌렀으면 리턴
    if(!DOMElements.aiExplanationBlock.classList.contains('hidden')) return;

    DOMElements.aiExplanationBlock.classList.remove('hidden');
    DOMElements.aiContentText.innerHTML = '<div class="spinner"></div> 해설을 생성하고 있습니다...';
    
    try {
        const qStr = encodeURIComponent(questions[currentIndex].question);
        // FIXME: API 연동시 실제 구조에 맞게 변경 (현재 임시 타임아웃)
        const res = await fetch(`/api/explain?id=${questions[currentIndex].id}`);
        const data = await res.json();
        
        if (data.explanation) {
            let text = filterText(data.explanation);

            // marked.js로 마크다운 변환 적용
            const formatted = window.marked ? window.marked.parse(text) : text.replace(/\n/g, '<br>');
            DOMElements.aiContentText.innerHTML = formatted;
            
            // MathJax 수식 렌더링 호출 (화학식, 첨자, 수식 변환)
            if (window.MathJax) {
                window.MathJax.typesetPromise([DOMElements.aiContentText]).catch((err) => console.log(err.message));
            }
        } else {
            DOMElements.aiContentText.innerHTML = '해설을 생성하지 못했습니다.';
        }
    } catch(e) {
        DOMElements.aiContentText.innerHTML = '에러 발생: ' + e.message;
    }
});

// 초기화 시작
document.addEventListener('DOMContentLoaded', init);
