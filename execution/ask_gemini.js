require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Gemini API 설정
const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;

if (apiKey) {
    genAI = new GoogleGenerativeAI(apiKey);
}

/**
 * 기출문제 해설을 요정하는 프롬프트 생성 및 API 호출
 * @param {Object} qData - 문항 1개 정보 (id, question, options, answer)
 */
async function generateExplanation(qData) {
    if (!genAI) {
        return "⚠️ **설정 오류**: `GEMINI_API_KEY` 환경 변수가 설정되지 않았습니다. 루트 폴더의 `.env` 파일에 API 키를 입력해주세요.";
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
당신은 국가기술자격증(에너지관리기사 등) 수험생을 지도하는 1타 강사입니다.
다음 기출문제를 보고 수험생이 한눈에 요점을 파악할 수 있도록 핵심만 간결하게 정리해주세요. 가독성이 매우 중요합니다.

[문제 정보]
- 문제 번호: ${qData.id}
- 지문: ${qData.question}
- 보기 1: ${qData.options[0]}
- 보기 2: ${qData.options[1]}
- 보기 3: ${qData.options[2]}
- 보기 4: ${qData.options[3]}
- 정답: ${qData.answer}번

[해설 구조 및 형식 (반드시 아래 1~4번 순서대로 작성할 것)]
1. 🎯 **문제 접근 방법**: 해당 문제의 핵심 포인트가 무엇인지 파악하고, 어떤 방향으로 풀어나가야 하는지 (핵심 포인트와 풀이 방향) 1~2줄로 명확히 제시해주세요.
2. 📖 **문제 필요 개념 정리**: 이 문제를 푸는 데 필수적인 이론, 핵심 개념, 그리고 공식들을 글머리 기호로 요약해주세요.
3. ✏️ **문제 상세 풀이**: 수식 계산과 단위 환산이 있다면 이를 포함하여, 왜 정답이 ${qData.answer}번인지 단계별 상세 풀이 과정을 적어주세요. (나머지 오답 보기가 왜 틀렸는지도 간략히 포함해주면 좋습니다.)
4. 🧠 **암기 방법**: 이 문제의 핵심 개념이나 공식 등을 수험생이 쉽게 뇌리에 박히도록 외울 수 있는 팁, 기발한 연상법, 혹은 앞글자 따기 등의 암기 비법을 하나 제시해주세요.
5. **스타일 조건**: 존댓말로 작성하고, 가독성을 위해 마크다운을 적극 활용해주세요. **특히, 화학식(예: H₂O, CO₂)이나 수식 단위(예: m², m³)를 표기할 때는 절대 일반 숫자를 쓰지 말고, 반드시 HTML 태그인 \`<sub>2</sub>\` (아랫첨자) 와 \`<sup>2</sup>\` (위첨자)를 명시적으로 사용하여 출력하세요. (예시: H<sub>2</sub>O, m<sup>3</sup>)**
`;

        const result = await model.generateContent(prompt);
        const response = result.response;
        return response.text();
    } catch (e) {
        console.error("Gemini API 호출 에러:", e);
        return `⚠️ **API 호출 에러 발생**: AI 해설을 가져올 수 없습니다. (${e.message})`;
    }
}

module.exports = {
    generateExplanation
};
