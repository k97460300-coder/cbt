const fs = require('fs');
const pdf = require('pdf-parse');
const path = require('path');

const targetPdf = path.join(__dirname, '..', '에너지관리기사20220424(교사용) (1).pdf');

async function extractText() {
    try {
        let dataBuffer = fs.readFileSync(targetPdf);
        let data = await pdf(dataBuffer);
        let text = data.text;

        // 헤더 / 꼬리말 등 불필요한 텍스트 1차 제거
        text = text.replace(/에너지관리기사.*?www\.comcbt\.com/g, '');
        text = text.replace(/최강 자격증 기출문제 전자문제집 CBT : www\.comcbt\.com/g, '');
        
        // 문제 번호 정규식: "숫자. " 로 시작
        // \n1. 와 같은 형태를 기준으로 문항 블록 스플릿
        const questionBlocks = text.split(/\n(?=\d+\.\s)/);
        
        const questions = [];
        const optionRegex = /([①②③④❶❷❸❹])/g;
        
        questionBlocks.forEach(block => {
            const matchList = [...block.matchAll(optionRegex)];
            if(matchList.length < 4) return; // 보기가 4개가 안되면 문제 블록이 아닐 확률 높음

            // 문제 번호 및 지문 추출 (첫번째 보기 기호 전까지)
            const firstOptionIndex = matchList[0].index;
            let rawQuestion = block.substring(0, firstOptionIndex).trim();
            
            // "1. 문제지문..." 에서 번호와 지문 분리
            const qMatch = rawQuestion.match(/^(\d+)\.\s([\s\S]+)$/);
            if(!qMatch) return;
            const qNum = parseInt(qMatch[1]);
            const qStr = qMatch[2].replace(/\s+/g, ' ').trim();

            const options = [];
            let answer = null;
            
            for(let i=0; i<4; i++) {
                const startIdx = matchList[i].index;
                const endIdx = (i === 3) ? block.length : matchList[i+1].index;
                let optText = block.substring(startIdx, endIdx);
                
                // 특수문자 마킹 확인(정답)
                const marker = optText.charAt(0);
                if (['❶','❷','❸','❹'].includes(marker)) {
                    answer = i + 1; // 1-based index
                }
                
                // 마커 제거 및 텍스트 정리
                optText = optText.substring(1).replace(/\s+/g, ' ').trim();
                options.push(optText);
            }
            
            if (options.length === 4 && answer !== null) {
                questions.push({
                    id: qNum,
                    question: qStr,
                    options: options,
                    answer: answer
                });
            }
        });

        // JSON 파일로 저장
        const tmpPath = path.join(__dirname, '..', '.tmp', 'questions.json');
        fs.writeFileSync(tmpPath, JSON.stringify(questions, null, 2));
        console.log(`총 ${questions.length}개의 문제 추출 완료: ${tmpPath}`);

    } catch (e) {
        console.log("PDF 파싱 에러 발생!");
        console.log(e.stack || e);
    }
}

extractText();

extractText();
