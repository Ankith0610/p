import { getSiteConfig } from "./site-config.js";

const QUIZ_GUARD_STORAGE_KEY = "quizGuardState";
const QUIZ_RESULT_STATUS_KEY = "quizResultStatus";
const QUIZ_RESULT_SUMMARY_KEY = "quizResultSummary";

const elements = {
    resultTitle: document.getElementById("resultTitle"),
    resultMessage: document.getElementById("resultMessage"),
    resultScore: document.getElementById("resultScore"),
    resultTime: document.getElementById("resultTime"),
    resultStatus: document.getElementById("resultStatus"),
    resultTimestamp: document.getElementById("resultTimestamp"),
    resumeSection: document.getElementById("resumeSection"),
    resumePasswordInput: document.getElementById("disqualificationResumePasswordInput"),
    resumeError: document.getElementById("resumeError"),
    resumeButton: document.getElementById("resumeQuizButton"),
    backButton: document.getElementById("backButton")
};

function getQuizStatus() {
    const params = new URLSearchParams(window.location.search);
    return params.get("status") || localStorage.getItem(QUIZ_RESULT_STATUS_KEY) || "submitted";
}

function getQuizSummary() {
    try {
        const parsed = JSON.parse(localStorage.getItem(QUIZ_RESULT_SUMMARY_KEY) || "{}");
        return {
            answeredCount: Number.isFinite(Number(parsed.answeredCount)) ? Number(parsed.answeredCount) : 0,
            totalQuestions: Number.isFinite(Number(parsed.totalQuestions)) ? Number(parsed.totalQuestions) : 0,
            elapsedSeconds: Number.isFinite(Number(parsed.elapsedSeconds)) ? Number(parsed.elapsedSeconds) : 0,
            completedAt: typeof parsed.completedAt === "string" ? parsed.completedAt : ""
        };
    } catch (error) {
        return {
            answeredCount: 0,
            totalQuestions: 0,
            elapsedSeconds: 0,
            completedAt: ""
        };
    }
}

function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Number(totalSeconds) || 0);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;

    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${remainder
        .toString()
        .padStart(2, "0")}`;
}

function formatTimestamp(value) {
    if (!value) {
        return "Result recorded just now";
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : `Recorded on ${parsed.toLocaleString()}`;
}

function renderResult(status, summary) {
    elements.resultScore.textContent = `${summary.answeredCount} / ${summary.totalQuestions}`;
    elements.resultTime.textContent = formatDuration(summary.elapsedSeconds);
    elements.resultTimestamp.textContent = formatTimestamp(summary.completedAt);
    elements.resumeError.textContent = "";
    elements.resumePasswordInput.value = "";

    if (status === "disqualified") {
        elements.resultTitle.textContent = "Quiz Disqualified";
        elements.resultMessage.textContent = "You left the quiz page more than 3 times, so you are disqualified.";
        elements.resultStatus.textContent = "Disqualified";
        elements.resumeSection.hidden = false;
        return;
    }

    elements.resultTitle.textContent = "Quiz Completed";
    elements.resultMessage.textContent = "Thank you for participating.";
    elements.resultStatus.textContent = "Completed";
    elements.resumeSection.hidden = true;
}

function clearDisqualificationState() {
    localStorage.removeItem(QUIZ_RESULT_STATUS_KEY);
    localStorage.removeItem(QUIZ_RESULT_SUMMARY_KEY);
    localStorage.removeItem("quizSubmitted");
    localStorage.setItem(
        QUIZ_GUARD_STORAGE_KEY,
        JSON.stringify({
            leaveCount: 0,
            pendingAttempt: 0,
            disqualified: false
        })
    );
}

async function resumeDisqualifiedQuiz() {
    const enteredPassword = elements.resumePasswordInput.value.trim();
    elements.resumeError.textContent = "";

    if (!enteredPassword) {
        elements.resumeError.textContent = "Enter the disqualification resume password.";
        return;
    }

    const config = await getSiteConfig();

    if (enteredPassword !== (config.disqualificationResumePassword || "")) {
        elements.resumeError.textContent = "Incorrect disqualification resume password.";
        elements.resumePasswordInput.value = "";
        return;
    }

    clearDisqualificationState();
    window.location.href = "quiz.html";
}

const quizStatus = getQuizStatus();
const quizSummary = getQuizSummary();

renderResult(quizStatus, quizSummary);

elements.resumeButton.addEventListener("click", resumeDisqualifiedQuiz);
elements.resumePasswordInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();
        resumeDisqualifiedQuiz();
    }
});

elements.backButton.addEventListener("click", () => {
    window.location.href = "dashboard.html";
});
