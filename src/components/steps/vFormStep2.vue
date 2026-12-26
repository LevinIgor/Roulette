<script setup>
import { ref, computed, watch, onBeforeUnmount } from "vue";

defineProps({
  isSubmitting: { type: Boolean, default: false },
  submitError: { type: String, default: "" },
});
const emit = defineEmits(["on-complete"]);

const AUTO_ADVANCE_DELAY = 350;

// Тексти відповідей порівнюються буква в букву в useFormQualification.js.
// Якщо змінюєте варіант тут — змініть його і там.
// exclusive — варіанти, які не можна поєднувати з іншими
const QUESTIONS = [
  {
    field: "worry",
    multiple: true,
    title: "Що зараз турбує вас найбільше?",
    hint: "Можна обрати кілька варіантів:",
    options: [
      "Набирається або не йде вага",
      "Нормальна вага, але не подобається якість тіла",
      "Немає енергії",
      "Мала вага - хочу набрати",
      "Проблеми зі здоров’ям через вагу",
      "Нічого не турбує - просто цікавлюсь",
    ],
    exclusive: ["Нічого не турбує - просто цікавлюсь"],
  },
  {
    field: "readiness",
    multiple: false,
    title: "Наскільки ви готові слідувати рекомендаціям спеціаліста, щоб вирішити свою проблему?",
    hint: "Оберіть варіант, який найкраще описує ваш стан:",
    options: [
      "10 з 10 - готова діяти системно й виконувати рекомендації",
      "8-9 з 10 - готова, якщо буде зрозумілий план і віра в результат",
      "6-7 з 10 - хочу змін, але боюсь, що зіллюсь",
      "4-5 з 10 - поки не впевнена, що готова щось змінювати",
      "1-3 з 10 - хочу результат, але не готова до змін",
    ],
  },
  {
    field: "attempts",
    multiple: true,
    title: "Як ви вже пробували це вирішувати?",
    hint: "Можна обрати кілька варіантів:",
    options: [
      "Дієти та обмеження (час, розмір порції і тд)",
      "Просто правильне харчування",
      "Спорт чи більше руху",
      "БАДи, уколи, інші медичні методи",
      "Все вищеперераховане",
      "Нічого системного",
    ],
    exclusive: ["Все вищеперераховане", "Нічого системного"],
  },
  {
    field: "hardest",
    multiple: true,
    title: "Що вам дається найскладніше?",
    hint: "Можна обрати кілька варіантів:",
    options: [
      "Наче стараюсь, а результату нема",
      "Періодично зриваюсь",
      "Не розумію, з чого почати",
      "Важко втримати результат",
      "Нема складнощів - все йде гладко👌",
    ],
    exclusive: ["Нема складнощів - все йде гладко👌"],
  },
  {
    field: "activity",
    multiple: false,
    title: "Чим ви зараз займаєтесь?",
    hint: "Важливо для розуміння рівня стресу та фіз. активності:",
    options: [
      "Працюю вдома / в офісі (більш сидяча робота)",
      "Робота на ногах / активна",
      "Декрет, не працюю",
      "Знаходжусь в пошуках роботи",
      "Пенсія, не працюю",
      "Інший тип зайнятості",
    ],
  },
];

// Збір відповідей користувача (масиви для множинного вибору, рядки для поодинокого)
const answers = ref({
  worry: [],
  readiness: null,
  attempts: [],
  hardest: [],
  activity: "",
});

const currentQuestionIndex = ref(0);
const question = computed(() => QUESTIONS[currentQuestionIndex.value]);
const isLastQuestion = computed(() => currentQuestionIndex.value === QUESTIONS.length - 1);

// Обчислюємо прогрес у відсотках для смужки зверху
const progressPercentage = computed(
  () => ((currentQuestionIndex.value + 1) / QUESTIONS.length) * 100,
);

const isSelected = (option) => {
  const answer = answers.value[question.value.field];
  return question.value.multiple ? answer.includes(option) : answer === option;
};

// Перевірка, чи заповнено поточний крок (для валідації кнопки "Далі")
const isCurrentStepValid = computed(() => question.value.options.some(isSelected));

let advanceTimer = null;

const nextQuestion = () => {
  clearTimeout(advanceTimer);

  if (isLastQuestion.value) {
    emit("on-complete", answers.value);
  } else {
    currentQuestionIndex.value++;
  }
};

const prevQuestion = () => {
  clearTimeout(advanceTimer);
  if (currentQuestionIndex.value > 0) currentQuestionIndex.value--;
};

const selectOption = (option) => {
  const { field, multiple } = question.value;

  if (multiple) {
    toggleMultiSelect(option);
    return;
  }

  answers.value[field] = option;

  // Один варіант обрано — одразу йдемо далі. На останньому питанні чекаємо на кнопку,
  // щоб анкета не відправилась випадковим дотиком
  clearTimeout(advanceTimer);
  if (!isLastQuestion.value) advanceTimer = setTimeout(nextQuestion, AUTO_ADVANCE_DELAY);
};

const toggleMultiSelect = (option) => {
  const { field, exclusive } = question.value;
  const selected = answers.value[field];

  if (selected.includes(option)) {
    answers.value[field] = selected.filter((item) => item !== option);
  } else if (exclusive.includes(option)) {
    answers.value[field] = [option];
  } else {
    answers.value[field] = [...selected.filter((item) => !exclusive.includes(item)), option];
  }
};

watch(currentQuestionIndex, () => window.scrollTo(0, 0), { flush: "post" });
onBeforeUnmount(() => clearTimeout(advanceTimer));
</script>

<template>
  <div
    class="w-full max-w-md bg-zinc-900 border border-zinc-800 px-5 pt-4 sm:px-6 rounded-2xl shadow-2xl relative select-none min-h-130 flex flex-col"
  >
    <div class="flex items-center justify-between min-h-11 mb-2">
      <button
        v-if="currentQuestionIndex > 0"
        type="button"
        @click="prevQuestion"
        :disabled="isSubmitting"
        class="min-h-11 -ml-3 px-3 text-sm font-semibold text-zinc-300 hover:text-zinc-100 rounded-lg transition-colors"
      >
        ← Назад
      </button>

      <span class="ml-auto text-xs font-bold text-emerald-400 tracking-wider uppercase">
        Крок {{ currentQuestionIndex + 1 }} з {{ QUESTIONS.length }}
      </span>
    </div>

    <div class="w-full h-1.5 bg-zinc-950 rounded-full overflow-hidden mb-6">
      <div
        class="h-full bg-emerald-500 transition-all duration-300 ease-out"
        :style="{ width: `${progressPercentage}%` }"
      ></div>
    </div>

    <div :key="question.field" class="flex-1 space-y-4 animate-slide-in">
      <h3 class="text-lg text-balance font-black text-zinc-100 leading-snug">{{ question.title }}</h3>
      <p class="text-sm text-balance text-zinc-400 -mt-2">{{ question.hint }}</p>

      <div class="grid grid-cols-1 gap-2 pt-1">
        <button
          v-for="option in question.options"
          :key="option"
          type="button"
          @click="selectOption(option)"
          :disabled="isSubmitting"
          :aria-pressed="isSelected(option)"
          :class="
            isSelected(option)
              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
              : 'border-zinc-800 bg-zinc-950/40 text-zinc-300 hover:border-zinc-700'
          "
          class="w-full p-3.5 text-left text-sm font-semibold border rounded-xl transition-all active:scale-[0.99] flex items-center gap-3"
        >
          <span
            :class="[
              question.multiple ? 'rounded-md' : 'rounded-full',
              isSelected(option) ? 'border-emerald-500 bg-emerald-500' : 'border-zinc-600',
            ]"
            class="w-5 h-5 shrink-0 border-2 flex items-center justify-center transition-colors"
          >
            <svg
              v-if="isSelected(option) && question.multiple"
              viewBox="0 0 12 12"
              class="w-3 h-3 fill-none stroke-zinc-950 stroke-2"
              aria-hidden="true"
            >
              <path d="M2 6.5 4.8 9 10 3.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span v-else-if="isSelected(option)" class="w-2 h-2 rounded-full bg-zinc-950"></span>
          </span>
          <span>{{ option }}</span>
        </button>
      </div>
    </div>

    <div
      class="sticky bottom-0 -mx-5 sm:-mx-6 px-5 sm:px-6 py-4 mt-4 bg-zinc-900 border-t border-zinc-800 rounded-b-2xl"
    >
      <p v-if="submitError" role="alert" class="mb-3 text-sm text-amber-400 leading-snug">
        {{ submitError }}
      </p>

      <button
        type="button"
        @click="nextQuestion"
        :disabled="!isCurrentStepValid || isSubmitting"
        class="w-full py-4 bg-emerald-500 text-zinc-950 font-black text-base rounded-xl hover:bg-emerald-400 active:scale-[0.99] disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-500/10 uppercase tracking-wide"
      >
        <template v-if="isSubmitting">Надсилаємо...</template>
        <template v-else-if="submitError">Спробувати ще раз</template>
        <template v-else-if="isLastQuestion">Надіслати анкету 🚀</template>
        <template v-else>Далі →</template>
      </button>
    </div>
  </div>
</template>

<style scoped>
.animate-slide-in {
  animation: slideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(12px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
</style>
