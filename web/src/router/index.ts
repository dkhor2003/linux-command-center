import { createRouter, createWebHistory } from 'vue-router'
import OverviewView fropm "@/views/OverviewView.vue"

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'overview', component: OverviewView },
    { path: '/processes', name: 'processes', component: () => import('@/views/ProcessesView.vue') },
    { path: '/disks', name: 'disks', component: () => import('@/views/DisksView.vue') },
    { path: '/services', name: 'services', component: () => import('@/views/ServicesView.vue') },
    { path: '/commands', name: 'commands', component: () => import('@/views/CommandsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: { name: 'overview' } },
  ],
})

export default router
