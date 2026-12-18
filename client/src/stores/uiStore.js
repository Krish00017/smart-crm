import { create } from 'zustand';

export const useUIStore = create((set) => ({
  sidebarOpen: true,
  dealPanelId: null,
  isCreateDealOpen: false,
  isCreateActivityOpen: false,
  modalData: null,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  
  openDealPanel: (dealId) => set({ dealPanelId: dealId }),
  closeDealPanel: () => set({ dealPanelId: null }),
  
  openCreateDeal: (data = {}) => set({ isCreateDealOpen: true, modalData: data }),
  closeCreateDeal: () => set({ isCreateDealOpen: false, modalData: null }),
  
  openCreateActivity: (data = {}) => set({ isCreateActivityOpen: true, modalData: data }),
  closeCreateActivity: () => set({ isCreateActivityOpen: false, modalData: null }),
  
  setModalData: (data) => set({ modalData: data })
}));
