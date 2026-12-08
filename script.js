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
const imagePreview = document.getElementById("imagePreview");
imageInput.addEventListener("change", function () {
    const file = imageInput.files[0];

    if (!file) {
        imagePreview.style.display = "none";
        imagePreview.removeAttribute("src");
        return;
    }

    const reader = new FileReader();

    reader.onload = function (e) {
        imagePreview.src = e.target.result;
        imagePreview.style.display = "block";
    };

    reader.readAsDataURL(file);
});

const analyzeBtn = document.getElementById("analyzeBtn");

const resultBox = document.getElementById("resultBox");
const resultContent = document.getElementById("resultContent");

const recentAnalysisBtns = document.querySelectorAll('a[href="#recent"]');

recentAnalysisBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
        loadRecentAnalyses();
    });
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

    if (!email || !password || !passwordCheck) {
        showNotice("입력하지 않은 항목이 있어요", "이메일과 비밀번호를 모두 입력해 주세요.", "error");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showNotice("이메일을 확인해 주세요", "올바른 이메일 주소를 입력해 주세요.", "error");
        return;
    }

    if (password.length < 6) {
        showNotice("비밀번호가 너무 짧아요", "비밀번호는 6자 이상 입력해 주세요.", "error");
        return;
    }

    if (password !== passwordCheck) {
        showNotice("비밀번호가 일치하지 않아요", "입력한 비밀번호를 다시 확인해 주세요.", "error");
        return;
    }

    try {
        await createUserWithEmailAndPassword(auth, email, password);

        signupModal.classList.add("hidden");

        signupEmail.value = "";
        signupPassword.value = "";
        signupPasswordCheck.value = "";

        showNotice("회원가입 완료!", "체키와 함께 시작해 보세요.");

    } catch (error) {
        console.error(error);

        if (error.code === "auth/email-already-in-use") {
            showNotice("이미 가입된 이메일이에요", "다른 이메일로 가입하거나 로그인해 주세요.", "error");
        } else if (error.code === "auth/invalid-email") {
            showNotice("이메일을 확인해 주세요", "올바른 이메일 주소를 입력해 주세요.", "error");
        } else if (error.code === "auth/weak-password") {
            showNotice("비밀번호를 확인해 주세요", "더 안전한 비밀번호를 입력해 주세요.", "error");
        } else {
            showNotice("회원가입 오류", "회원가입 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.", "error");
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
        showNotice(
    "입력하지 않은 항목이 있어요",
    "이메일과 비밀번호를 모두 입력해 주세요.",
    "error"
);
        return;
    }

    try {
        const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        loginModal.classList.add("hidden");

        showNotice(
        "로그인 성공!",
        "체키와 함께 안전하게 메시지를 확인해 보세요."
        );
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
            showNotice(
            "로그인 정보를 확인해 주세요",
            "이메일 또는 비밀번호가 올바르지 않습니다.",
             "error"
            );
        } else {
            showNotice(
        "로그인 오류",
        "로그인 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.",
        "error"
       );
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

                document.getElementById("successTitle").innerText = "로그아웃 완료!";

               document.getElementById("successMessage").innerText =
               "안전하게 로그아웃되었어요. 다음에 또 만나요!";

               document.getElementById("successModal").classList.remove("hidden");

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


/* ==============================
   RED FLAG 공통 알림창
============================== */

const successModal = document.getElementById("successModal");
const successConfirm = document.getElementById("successConfirm");

function showNotice(title, message, type = "success") {
    document.getElementById("successTitle").innerText = title;
    document.getElementById("successMessage").innerText = message;

    const icon = successModal.querySelector(".success-icon");

    icon.innerText = type === "success" ? "✓" : "!";
    icon.style.color = type === "success" ? "#e45757" : "#d97706";
    icon.style.background = type === "success" ? "#fff0f0" : "#fff4e5";

    successModal.classList.remove("hidden");
}

successConfirm.onclick = function () {
    successModal.classList.add("hidden");
};

successModal.onclick = function (event) {
    if (event.target === successModal) {
        successModal.classList.add("hidden");
    }
};
