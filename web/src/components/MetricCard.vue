<template>
    <v-card variant="outlined" class="h-100">
        <v-card-item>
            <template #prepend>
                <v-icon :icon="icon" :color="color"/>
            </template>
            <v-card-title class="text-body-1">
                {{ title }}
            </v-card-title>
            <template #append>
                <span class="text-h6 font-weight-bold">
                    {{ value }}
                </span>
            </template>
        </v-card-item>

        <v-card-text>
            <v-progress-linear 
                v-if="percent !== undefined"
                :model-value="percent"
                :color="color"
                height="8"
                rounded
                class="mb-3"
            />
            <div class="text-medium-emphasis text-body-2">
                {{ detail }}
            </div>

            <!-- Live history. Needs at least two points to draw a line. -->
            <v-sparkline
                v-if="history && history.length > 1"
                :model-value="history"
                :color="color"
                :min="min"
                :max="max"
                line-width="2"
                height="60"
                padding="4"
                smooth
                fill
                auto-draw
                class="mt-3"
            />
            <slot/>
        </v-card-text>
    </v-card>
</template>

<script setup lang="ts">
withDefaults(
    defineProps<{
        title: string
        icon: string
        value: string
        detail?: string
        percent?: number // shows bar when given
        history?: number[] // shows sparkline when given
        color?: string
        min?: number
        max?: number
    }>(),
    {
        detail: '',
        color: 'primary',
        percent: undefined,
        history: undefined,
        min: undefined,
        max: undefined
    }
)
</script>