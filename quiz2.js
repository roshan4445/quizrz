let currentQuestions = [];
let question_no = 0;
let userscore = 0;
// Api key
const API_KEY = "AIzaSyAk6QDJSLTbfd1X-SBtrezdl8zI9yAD5oE";
// DOM ELEMENTS
const logincontainer = document.getElementById("logincontainer");
const customselection = document.getElementById("customselection");
const quizcontainer = document.getElementById("quizcontainer");
const loadingOverlay = document.getElementById("loadingOverlay");
const questionscontainer = document.getElementById("questionscontainer");
const optionscontainer = document.getElementById("optionscontainer");
const scoreDisplay = document.getElementById("score");
const displayname = document.getElementById("displayname");
const nxtBtn = document.getElementById("nxtbtn");

async function fetchQuestions() {
    const num = document.getElementById("numberofquestions").value;
    const diff = document.getElementById("difficulty").value;
    const subj = document.getElementById("subject").value;

    if (loadingOverlay) loadingOverlay.classList.remove("hidden");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${API_KEY}`;
    const prompt = `Generate a technical quiz for ${subj}. Create ${num} multiple-choice questions at a ${diff} level. Return ONLY a JSON array: 
    [{"question": "text", "incorrect_answers": ["a", "b", "c"], "correct_answer": "correct"}]`;

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    responseMimeType: "application/json",
                    temperature: 0.2
                },
                safetySettings: [{
                        category: "HARM_CATEGORY_HARASSMENT",
                        threshold: "BLOCK_NONE"
                    },
                    {
                        category: "HARM_CATEGORY_HATE_SPEECH",
                        threshold: "BLOCK_NONE"
                    },
                    {
                        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                        threshold: "BLOCK_NONE"
                    },
                    {
                        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                        threshold: "BLOCK_NONE"
                    }
                ]
            })
        });

        const data = await response.json();
        if (data.error) {
            throw new Error(`API Error ${data.error.code}: ${data.error.message}`);
        }
        if (!data.candidates || data.candidates.length === 0) {
            throw new Error("No candidates returned. Check your API Key or region.");
        }
        const candidate = data.candidates[0];
        if (candidate.finishReason === "SAFETY") {
            throw new Error("REJECTED: Gemini's safety filters blocked this subject. Try a different topic.");
        }
        if (!candidate.content || !candidate.content.parts) {
            throw new Error(`REJECTED: Reason was ${candidate.finishReason}`);
        }
        const rawText = candidate.content.parts[0].text;
        currentQuestions = JSON.parse(rawText);
        question_no = 0;
        userscore = 0;
        scoreDisplay.textContent = "Score: 0";
        displayQuestion();
    } catch (error) {
        console.error("DEBUG INFO:", error);
        alert("CRITICAL ERROR: " + error.message);
    } finally {
        if (loadingOverlay) loadingOverlay.classList.add("hidden");
    }
}

function displayQuestion() {
    optionscontainer.innerHTML = "";
    questionscontainer.innerHTML = "";
    quizcontainer.classList.remove("hidden");
    customselection.classList.add("hidden");
    logincontainer.classList.add("hidden");

    const qData = currentQuestions[question_no];

    const qTitle = document.createElement("h2");
    qTitle.className = "text-xl font-bold bg-white p-6 rounded-xl shadow border-l-4 border-blue-500 mb-4 whitespace-pre-wrap";
    qTitle.textContent = `${question_no + 1}. ${qData.question}`;
    questionscontainer.appendChild(qTitle);

    const options = [...qData.incorrect_answers, qData.correct_answer];
    shuffleArray(options);

    options.forEach(opt => {
        const btn = document.createElement("button");
        btn.textContent = opt;
        btn.className = "w-full text-left p-4 bg-white border-2 border-gray-100 rounded-xl hover:bg-blue-50 transition-all font-mono block mb-2 shadow-sm";

        btn.onclick = () => {
            const allBtns = optionscontainer.querySelectorAll("button");
            allBtns.forEach(b => b.disabled = true);

            if (opt === qData.correct_answer) {
                btn.style.backgroundColor = "#22c55e";
                btn.style.color = "white";
                userscore++;
            } else {
                btn.style.backgroundColor = "#ef4444";
                btn.style.color = "white";
                allBtns.forEach(b => {
                    if (b.textContent === qData.correct_answer) {
                        b.style.border = "4px solid #22c55e";
                    }
                });
            }
            scoreDisplay.textContent = "Score: " + userscore;
        };
        optionscontainer.appendChild(btn);
    });
}

function nextQuestion() {
    if (question_no < currentQuestions.length - 1) {
        question_no++;
        displayQuestion();
    } else {
        questionscontainer.innerHTML = `
            <div class='text-center p-10 bg-white rounded-xl shadow'>
                <h2 class='text-2xl font-bold mb-2'>Quiz Completed!</h2>
                <p class='text-xl'>Your Score: ${userscore} / ${currentQuestions.length}</p>
            </div>`;
        optionscontainer.innerHTML = "";
        if (nxtBtn) nxtBtn.classList.add("hidden");
        document.getElementById("restart").classList.remove("hidden");
        document.getElementById("logout").classList.remove("hidden");
    }
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}
document.getElementById("loginbtn").addEventListener("click", () => {
    const name = document.getElementById("name").value;
    if (name.trim() !== "") {
        displayname.textContent = "Name: " + name;
        logincontainer.classList.add("hidden");
        customselection.classList.remove("hidden");
    }
});

document.getElementById("taketest").addEventListener("click", fetchQuestions);
if (nxtBtn) nxtBtn.addEventListener("click", nextQuestion);
document.getElementById("restart").addEventListener("click", () => location.reload());
document.getElementById("logout").addEventListener("click", () => location.reload());