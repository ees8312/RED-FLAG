import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    serverTimestamp,
    query,
    orderBy,
    limit,
    getDocs
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// Firebase 설정
const firebaseConfig = {
  apiKey: "AIzaSyAoS7hDo5JmfAo2BTbPOmsEEK1eKDJkScA",
  authDomain: "red-flag-3c75f.firebaseapp.com",
  projectId: "red-flag-3c75f",
  storageBucket: "red-flag-3c75f.firebasestorage.app",
  messagingSenderId: "637087719859",
  appId: "1:637087719859:web:cab88dd0756c261367abc6",
  measurementId: "G-HRDJYGPPJF"
};


// Firebase 시작
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const textTab = document.getElementById("textTab");
const imageTab = document.getElementById("imageTab");

const textBox = document.getElementById("textAreaBox");
const imageBox = document.getElementById("imageAreaBox");

const messageInput = document.getElementById("messageInput");
const imageInput = document.getElementById("imageInput");

const analyzeBtn = document.getElementById("analyzeBtn");

const resultBox = document.getElementById("resultBox");
const resultContent = document.getElementById("resultContent");

const recentAnalysisBtn = document.querySelector('a[href="#recent"]');

recentAnalysisBtn.addEventListener("click", function () {
    loadRecentAnalyses();
});

let mode = "text";


// ==============================
// 텍스트 입력 탭
// ==============================

textTab.onclick = function () {

    mode = "text";

    textTab.classList.add("active");
    imageTab.classList.remove("active");

    textBox.classList.remove("hidden");
    imageBox.classList.add("hidden");
};


// ==============================
// 이미지 업로드 탭
// ==============================

imageTab.onclick = function () {

    mode = "image";

    imageTab.classList.add("active");
    textTab.classList.remove("active");

    imageBox.classList.remove("hidden");
    textBox.classList.add("hidden");
};


// ==============================
// AI 분석
// ==============================

analyzeBtn.onclick = async function () {

    try {

        analyzeBtn.innerText = "체키가 분석 중...";
        analyzeBtn.disabled = true;

        let response;


        // ==========================
        // 텍스트 분석
        // ==========================

        if (mode === "text") {

            const message = messageInput.value.trim();

            if (message === "") {
                alert("분석할 메시지를 입력해주세요!");
                return;
            }

            response = await fetch("/api/analyze", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message
                })

            });

        }


        // ==========================
        // 이미지 분석
        // ==========================

        else {

            const file = imageInput.files[0];

            if (!file) {
                alert("분석할 이미지를 선택해주세요!");
                return;
            }

            const formData = new FormData();

            formData.append("image", file);

            response = await fetch("/api/analyze-image", {

                method: "POST",

                body: formData

            });

        }


        // ==========================
        // 서버 결과 받기
        // ==========================

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "분석 실패");
        }

        if (mode === "text") {
        await saveAnalysis(data, "text", messageInput.value.trim());
        } else {
        await saveAnalysis(data, "image", "");
}
        // ==========================
        // 의심 표현 만들기
        // ==========================

        const phrases = (data.suspiciousPhrases || [])
            .map(
                phrase =>
                    `<span class="phrase-tag">${phrase}</span>`
            )
            .join("");


        // ==========================
        // 결과 화면 출력
        // ==========================

        resultContent.innerHTML = `

            <div class="risk-summary">

                <div class="risk-score">
                    ${data.riskScore}%
                </div>

                <div class="risk-text">

                    <span class="risk-label">
                        ${data.riskLevel}
                    </span>

                    <p>스미싱 · 사기 위험 가능성</p>

                </div>

            </div>


            <div class="risk-bar">

                <div
                    class="risk-bar-fill"
                    style="width: ${data.riskScore}%">
                </div>

            </div>


            <div class="result-card">

                <h3>🚨 사기 유형</h3>

                <p>
                    ${data.scamType}
                </p>

            </div>


            <div class="result-card">

                <h3>🔎 의심되는 표현</h3>

                <div class="phrase-list">
                    ${phrases}
                </div>

            </div>


            <div class="result-card">

                <h3>💬 왜 위험한가요?</h3>

                <p>
                    ${data.reason}
                </p>

            </div>


            <div class="result-card action-card">

                <h3>🛡️ 체키의 대처 방법</h3>

                <p>
                    ${data.action}
                </p>

            </div>

        `;


        // 결과창 보여주기
        resultBox.classList.remove("hidden");


        // 결과창으로 자동 이동
        resultBox.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });


    } catch (error) {

        console.error(error);

        alert(
            "AI 분석 중 오류가 발생했습니다.\n\n" +
            error.message
        );

    } finally {

        analyzeBtn.innerText = "🔍 AI 분석하기";
        analyzeBtn.disabled = false;

    }

};
// ==============================
// 회원가입 모달
// ==============================

const signupBtn = document.querySelector(".join-btn");
const signupModal = document.getElementById("signupModal");
const signupClose = document.getElementById("signupClose");

if (signupBtn) {
    signupBtn.onclick = function () {
        signupModal.classList.remove("hidden");
    };
}

signupClose.onclick = function () {
    signupModal.classList.add("hidden");
};

// 모달 바깥쪽 클릭하면 닫기
signupModal.onclick = function (event) {
    if (event.target === signupModal) {
        signupModal.classList.add("hidden");
    }
};

// ==============================
// Firebase 실제 회원가입
// ==============================

const signupEmail = document.getElementById("signupEmail");
const signupPassword = document.getElementById("signupPassword");
const signupPasswordCheck = document.getElementById("signupPasswordCheck");
const signupSubmit = document.getElementById("signupSubmit");

signupSubmit.onclick = async function () {

    const email = signupEmail.value.trim();
    const password = signupPassword.value;
    const passwordCheck = signupPasswordCheck.value;

    // 입력 확인
    if (email === "" || password === "" || passwordCheck === "") {
        alert("이메일과 비밀번호를 모두 입력해주세요.");
        return;
    }

    // 비밀번호 길이 확인
    if (password.length < 6) {
        alert("비밀번호는 6자 이상 입력해주세요.");
        return;
    }

    // 비밀번호 일치 확인
    if (password !== passwordCheck) {
        alert("비밀번호가 일치하지 않습니다.");
        return;
    }

    try {

        await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        alert("RED FLAG 회원가입이 완료되었습니다!");

        // 회원가입 창 닫기
        signupModal.classList.add("hidden");

        // 입력창 비우기
        signupEmail.value = "";
        signupPassword.value = "";
        signupPasswordCheck.value = "";

    } catch (error) {

        console.error(error);

        if (error.code === "auth/email-already-in-use") {
            alert("이미 가입된 이메일입니다.");
        } else if (error.code === "auth/invalid-email") {
            alert("이메일 형식이 올바르지 않습니다.");
        } else if (error.code === "auth/weak-password") {
            alert("비밀번호를 더 안전하게 입력해주세요.");
        } else {
            alert("회원가입 중 오류가 발생했습니다.\n" + error.message);
        }

    }

};

// ==============================
// 로그인
// ==============================

const loginBtn = document.querySelector(".login-btn");
const loginModal = document.getElementById("loginModal");
const loginClose = document.getElementById("loginClose");

const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginSubmit = document.getElementById("loginSubmit");


// 로그인 창 열기
loginBtn.addEventListener("click", function () {
    loginModal.classList.remove("hidden");
});


// 로그인 창 닫기
loginClose.onclick = function () {
    loginModal.classList.add("hidden");
};


// 바깥쪽 누르면 닫기
loginModal.onclick = function (event) {

    if (event.target === loginModal) {
        loginModal.classList.add("hidden");
    }

};


// 실제 Firebase 로그인
loginSubmit.onclick = async function () {

    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    if (email === "" || password === "") {
        alert("이메일과 비밀번호를 입력해주세요.");
        return;
    }

    try {

        const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        alert("RED FLAG 로그인에 성공했습니다!");

        console.log(
            "로그인 사용자:",
            userCredential.user.email
        );

        loginModal.classList.add("hidden");

        loginEmail.value = "";
        loginPassword.value = "";

    } catch (error) {

        console.error(error);

        if (
            error.code === "auth/invalid-credential" ||
            error.code === "auth/wrong-password" ||
            error.code === "auth/user-not-found"
        ) {
            alert("이메일 또는 비밀번호가 올바르지 않습니다.");
        } else {
            alert("로그인 중 오류가 발생했습니다.\n" + error.message);
        }

    }

};

// ==============================
// 로그인 상태 / 로그아웃
// ==============================

onAuthStateChanged(auth, (user) => {

    if (user) {

        // 로그인 상태
        loginBtn.innerText = user.email;
        signupBtn.innerText = "로그아웃";

        signupBtn.onclick = async function () {

            try {

                await signOut(auth);

                alert("로그아웃되었습니다.");

            } catch (error) {

                console.error(error);
                alert("로그아웃 중 오류가 발생했습니다.");

            }

        };

    } else {

        // 로그아웃 상태
        loginBtn.innerText = "로그인";
        signupBtn.innerText = "회원가입";

        // 로그인 버튼
        loginBtn.onclick = function () {
            loginModal.classList.remove("hidden");
        };

        // 회원가입 버튼
        signupBtn.onclick = function () {
            signupModal.classList.remove("hidden");
        };

    }

});

// ==============================
// AI 분석 기록 Firestore 저장
// ==============================

async function saveAnalysis(data, inputType, originalMessage = "") {

    const user = auth.currentUser;

    // 로그인하지 않은 경우 저장하지 않음
    if (!user) {
        console.log("로그인하지 않아 분석 기록을 저장하지 않습니다.");
        return;
    }

    try {

        await addDoc(
            collection(db, "users", user.uid, "analyses"),
            {
                type: inputType,
                message: originalMessage,

                riskScore: data.riskScore,
                riskLevel: data.riskLevel,
                scamType: data.scamType,
                suspiciousPhrases: data.suspiciousPhrases,
                reason: data.reason,
                action: data.action,

                createdAt: serverTimestamp()
            }
        );

        console.log("분석 기록 저장 완료!");

    } catch (error) {

        console.error("분석 기록 저장 실패:", error);

    }

}

// ==============================
// 최근 분석 기록 불러오기
// ==============================

async function loadRecentAnalyses() {

    const user = auth.currentUser;

    if (!user) {
        alert("최근 분석 기록을 보려면 로그인해주세요.");
        return;
    }

    try {
        const analysesRef = collection(
            db,
            "users",
            user.uid,
            "analyses"
        );

        const recentQuery = query(
            analysesRef,
            orderBy("createdAt", "desc"),
            limit(5)
        );

        const querySnapshot = await getDocs(recentQuery);

        const analyses = [];

        querySnapshot.forEach((doc) => {
            analyses.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log("최근 분석 기록:", analyses);

        const recentList = document.getElementById("recentList");

recentList.innerHTML = "";

if (analyses.length === 0) {
    recentList.innerHTML = `
        <div class="recent-item">
            <span>아직 분석 기록이 없습니다.</span>
        </div>
    `;
    return;
}

analyses.forEach((analysis) => {

    let riskClass = "safe";

    if (
        analysis.riskLevel === "위험" ||
        analysis.riskLevel === "매우 위험"
    ) {
        riskClass = "danger";
    } else if (analysis.riskLevel === "주의") {
        riskClass = "warning";
    }

    const title =
        analysis.type === "image"
            ? "이미지 분석"
            : analysis.message || "메시지 분석";

    const recentItem = document.createElement("div");
recentItem.className = "recent-item";

const titleSpan = document.createElement("span");
titleSpan.textContent = title;

const riskStrong = document.createElement("strong");
riskStrong.className = riskClass;
riskStrong.textContent = analysis.riskLevel;

recentItem.appendChild(titleSpan);
recentItem.appendChild(riskStrong);

recentItem.addEventListener("click", () => {
    showRecentAnalysisDetail(analysis);
});

recentList.appendChild(recentItem);
});


    } catch (error) {
        console.error("최근 분석 기록 불러오기 실패:", error);
    }
}

function showRecentAnalysisDetail(analysis) {
    const phrases = (analysis.suspiciousPhrases || [])
        .map(phrase => `<span class="phrase-tag">${phrase}</span>`)
        .join("");

    resultContent.innerHTML = `
        <div class="risk-summary">
            <div class="risk-score">${analysis.riskScore}%</div>

            <div class="risk-text">
                <span class="risk-label">${analysis.riskLevel}</span>
                <p>스미싱 · 사기 위험 가능성</p>
            </div>
        </div>

        <div class="result-detail">
            <h3>사기 유형</h3>
            <p>${analysis.scamType || "분류되지 않음"}</p>
        </div>

        <div class="result-detail">
            <h3>의심 표현</h3>
            <div class="phrase-list">
                ${phrases || "<span>의심 표현 없음</span>"}
            </div>
        </div>

        <div class="result-detail">
            <h3>판단 이유</h3>
            <p>${analysis.reason || "분석 내용이 없습니다."}</p>
        </div>

        <div class="result-detail action-card">
            <h3>체키의 대처 방법</h3>
            <p>${analysis.action || "대처 방법이 없습니다."}</p>
        </div>
    `;

    resultBox.classList.remove("hidden");

    resultBox.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}