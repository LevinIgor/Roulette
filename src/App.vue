<script setup>
import { ref, onMounted } from "vue";
import vRouletteStep from "@/components/steps/vRouletteStep.vue";
import vPrizeStep from "@/components/steps/vPrizeStep.vue";
import vFormStep from "@/components/steps/vFormStep2.vue";
import vEndStep from "@/components/steps/vEndStep.vue";
import vConfetti from "@/components/vConfetti.vue";
import { useRoute } from "vue-router";

import { checkSolvency } from "@/composable/useFormQualification.js";

const STEPS = ["roulette", "prize", "form", "end"];
const SUBMIT_TIMEOUT = 20000;
const CONFETTI_DURATION = 4000;

const currentStep = ref("");
const endVariant = ref("target");
const isSubmitting = ref(false);
const submitError = ref("");
const showConfetti = ref(false);
const route = useRoute();
const isLocalhost = window.location.hostname === "localhost";

const scrollToTop = () => window.scrollTo(0, 0);

function handleWin() {
  showConfetti.value = true;
  setTimeout(() => (showConfetti.value = false), CONFETTI_DURATION);
}

async function handleFormComplete(answers) {
  if (isSubmitting.value) return;

  const isSolvent = checkSolvency(answers);
  endVariant.value = isSolvent ? "target" : "other";
  submitError.value = "";

  // Локально немає /api, тому просто показуємо фінальний екран
  if (isLocalhost) {
    currentStep.value = STEPS[3];
    return;
  }

  if (!route.query.user_id) {
    submitError.value =
      "Не вдалося визначити ваш профіль. Відкрийте, будь ласка, посилання з Директу ще раз.";
    return;
  }

  isSubmitting.value = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SUBMIT_TIMEOUT);

  try {
    const response = await fetch("/api/submit-quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_id: route.query.user_id,
        is_solvent: isSolvent,
        answers: answers,
        username: route.query.username || null,
        source: route.query.source || null,
      }),
      signal: controller.signal,
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    currentStep.value = STEPS[3];
  } catch (error) {
    console.error("Помилка відправки:", error);
    submitError.value = "Не вдалося надіслати анкету. Перевірте інтернет і спробуйте ще раз.";
    // Після успіху не розблоковуємо кнопку, щоб анкета не пішла двічі
    isSubmitting.value = false;
  } finally {
    clearTimeout(timeout);
  }
}

onMounted(async () => {
  if (isLocalhost) {
    currentStep.value = STEPS[0];
    return;
  }

  await new Promise((resolve) => setTimeout(resolve, 0));
  const userId = route.query.user_id || null;

  if (userId) {
    try {
      const response = await fetch(`/api/check-user?user_id=${userId}`);
      const result = await response.json();

      if (result.already_played) endVariant.value = "played";
      currentStep.value = result.already_played ? STEPS[3] : STEPS[0];
    } catch (error) {
      console.error("Ошибка проверки повторного прохождения:", error);
      currentStep.value = STEPS[0];
    }
  } else {
    currentStep.value = STEPS[0];
  }
});
</script>

<template>
  <div
    class="flex flex-col text-center select-none relative w-full min-h-dvh bg-zinc-950 overflow-x-clip"
  >
    <div class="absolute inset-0 pointer-events-none overflow-hidden z-0 bg-zinc-950">
      <div
        class="absolute -top-32 -left-20 w-96 h-96 bg-emerald-500/25 rounded-full blur-[90px] animate-blob transform-gpu"
      ></div>
      <div
        class="absolute top-1/4 -right-32 w-96 h-96 bg-zinc-700/40 rounded-full blur-[110px] animate-blob animation-delay-2000 transform-gpu"
      ></div>
      <div
        class="absolute -bottom-32 -left-20 w-96 h-96 bg-emerald-600/20 rounded-full blur-[100px] animate-blob animation-delay-4000 transform-gpu"
      ></div>
    </div>

    <vConfetti v-if="showConfetti" />

    <div class="relative z-10 w-full flex-1 flex flex-col items-center justify-center p-5">
      <Transition name="step-fade" mode="out-in" @before-enter="scrollToTop">
        <vRouletteStep
          v-if="currentStep === 'roulette'"
          key="roulette"
          @on-win="handleWin"
          @on-complete="currentStep = STEPS[1]"
        />
        <vPrizeStep
          v-else-if="currentStep === 'prize'"
          key="prize"
          @on-complete="currentStep = STEPS[2]"
        />
        <vFormStep
          v-else-if="currentStep === 'form'"
          key="form"
          :is-submitting="isSubmitting"
          :submit-error="submitError"
          @on-complete="handleFormComplete"
        />
        <vEndStep v-else-if="currentStep === 'end'" key="end" :variant="endVariant" />
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.step-fade-enter-active,
.step-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
  will-change: transform, opacity;
}

.step-fade-leave-to {
  opacity: 0;
  filter: blur(2px);
}

.step-fade-enter-from {
  opacity: 0;
  filter: blur(2px);
  transform: translateY(-4px);
}

.animate-blob {
  will-change: transform;
  animation: blob-animation 14s infinite alternate ease-in-out;
}

@keyframes blob-animation {
  0% {
    transform: translate(0px, 0px) scale(1);
  }
  50% {
    transform: translate(60px, 40px) scale(1.15);
  }
  100% {
    transform: translate(-40px, -60px) scale(0.9);
  }
}

.animation-delay-2000 {
  animation-delay: 2s;
}
.animation-delay-4000 {
  animation-delay: 4s;
}
</style>
