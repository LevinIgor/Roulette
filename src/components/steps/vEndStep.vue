<script setup>
import { computed } from "vue";

// target — цільовий лід, other — нецільовий, played — людина вже проходила рулетку
const props = defineProps({
  variant: { type: String, default: "target" },
});

const CONTENT = {
  target: {
    icon: "🎁",
    title: "Бонус зафіксовано!",
    steps: [
      {
        title: "Перевірте свій Директ",
        text: "Бот уже надіслав вам автоматичне підтвердження виграшу та перші інструкції у приватні повідомлення.",
      },
      {
        title: "Очікуйте на особисте повідомлення",
        text: "Я вивчу вашу анкету найближчим часом, і ми погодимо зручну дату та час для нашої зустрічі в Zoom.",
      },
    ],
  },
  other: {
    icon: "💚",
    title: "Дякую за анкету!",
    steps: [
      {
        title: "Перевірте свій Директ",
        text: "Бот надішле вам повідомлення з подальшими інструкціями.",
      },
    ],
  },
  played: {
    icon: "👋",
    title: "Ви вже брали участь",
    steps: [
      {
        title: "Перевірте свій Директ",
        text: "Крутити колесо можна лише один раз. Усі подробиці — у нашому діалозі.",
      },
    ],
  },
};

const content = computed(() => CONTENT[props.variant]);
</script>

<template>
  <div
    class="w-full max-w-md bg-transparent sm:bg-zinc-900 border border-transparent sm:border-zinc-800 p-0 sm:p-6 rounded-none sm:rounded-2xl shadow-none sm:shadow-2xl text-center select-none relative"
  >
    <div
      class="relative w-18 h-18 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-5 flex items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/30 shadow-[0_0_30px_rgba(16,185,129,0.15)]"
    >
      <span class="text-3xl sm:text-4xl">{{ content.icon }}</span>
    </div>

    <h2 class="text-2xl font-black text-emerald-400 leading-tight mb-5">
      {{ content.title }}
    </h2>

    <h3 class="text-xs font-bold text-zinc-400 uppercase tracking-widest text-left mb-3 px-1">
      Що робити далі:
    </h3>

    <div class="space-y-3 text-left mb-4">
      <div
        v-for="(step, index) in content.steps"
        :key="step.title"
        class="flex gap-3.5 items-start bg-zinc-950/30 p-4 rounded-xl border border-zinc-800"
      >
        <div
          v-if="content.steps.length > 1"
          class="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-xs font-black text-emerald-400 shrink-0"
        >
          {{ index + 1 }}
        </div>
        <div>
          <h4 class="text-base font-bold text-zinc-100 leading-snug">{{ step.title }}</h4>
          <p class="text-sm text-zinc-300 mt-1 leading-relaxed">{{ step.text }}</p>
        </div>
      </div>
    </div>

    <div class="bg-amber-500/5 border border-amber-500/20 p-4 rounded-xl text-left">
      <p class="text-sm text-amber-400 leading-relaxed">
        ⚠️ <strong class="text-zinc-100 font-bold">Важливо:</strong> Якщо ми не підписані взаємно,
        повідомлення може потрапити в папку <span class="font-bold underline">«Запити»</span>.
        Обов'язково загляньте туди!
      </p>
    </div>

    <p class="text-sm text-zinc-400 mt-4">Цю сторінку можна закрити.</p>
  </div>
</template>
