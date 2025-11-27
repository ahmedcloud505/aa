
import React from 'react';
import { X, Sun, Moon, Settings, Sidebar, CreditCard, Layout, Eye, EyeOff, Circle, CheckCircle2, AlignLeft, AlignRight, PanelTop, PanelLeft } from 'lucide-react';
import { AppSettings, ThemeColor } from '../types';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdate: (key: keyof AppSettings, value: any) => void;
}

const colors: ThemeColor[] = ['blue', 'indigo', 'violet', 'emerald', 'orange', 'cyan', 'rose', 'amber'];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ isOpen, onClose, settings, onUpdate }) => {
  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity" 
          onClick={onClose}
        />
      )}
      
      {/* Drawer */}
      <div className={`fixed inset-y-0 right-0 w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out border-l border-gray-200 flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-gray-100">
           <h2 className="text-xl font-bold text-slate-800">Settings</h2>
           <button 
             onClick={onClose}
             className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
           >
             <X className="w-5 h-5" />
           </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-5 space-y-8">
           
           {/* Navigation Layout */}
           <section>
             <h3 className="text-sm font-bold text-slate-800 mb-3">Navigation Layout</h3>
             <div className="grid grid-cols-2 gap-3">
                <button 
                   onClick={() => onUpdate('navLayout', 'vertical')}
                   className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                     settings.navLayout === 'vertical' 
                        ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50 text-${settings.primaryColor}-700` 
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                   }`}
                >
                   <PanelLeft className="w-6 h-6" />
                   <span className="text-xs font-medium">Sidebar</span>
                </button>
                <button 
                   onClick={() => onUpdate('navLayout', 'horizontal')}
                   className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                     settings.navLayout === 'horizontal' 
                        ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50 text-${settings.primaryColor}-700` 
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                   }`}
                >
                   <PanelTop className="w-6 h-6" />
                   <span className="text-xs font-medium">Top Menu</span>
                </button>
             </div>
           </section>

           {/* Sidebar Position (Only if Vertical) */}
           {settings.navLayout === 'vertical' && (
             <section className="animate-in fade-in slide-in-from-top-2">
               <h3 className="text-sm font-bold text-slate-800 mb-3">Sidebar Position</h3>
               <div className="grid grid-cols-2 gap-3">
                  <button 
                     onClick={() => onUpdate('sidebarPosition', 'left')}
                     className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                       settings.sidebarPosition === 'left' 
                          ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50 text-${settings.primaryColor}-700` 
                          : 'border-slate-200 text-slate-500 hover:border-slate-300'
                     }`}
                  >
                     <AlignLeft className="w-6 h-6" />
                     <span className="text-xs font-medium">Left Side</span>
                  </button>
                  <button 
                     onClick={() => onUpdate('sidebarPosition', 'right')}
                     className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                       settings.sidebarPosition === 'right' 
                          ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50 text-${settings.primaryColor}-700` 
                          : 'border-slate-200 text-slate-500 hover:border-slate-300'
                     }`}
                  >
                     <AlignRight className="w-6 h-6" />
                     <span className="text-xs font-medium">Right Side</span>
                  </button>
               </div>
             </section>
           )}

           <hr className="border-slate-100" />

           {/* Mode */}
           <section>
             <h3 className="text-sm font-bold text-slate-800 mb-3">Theme Mode</h3>
             <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'light', icon: Sun, label: 'Light' },
                  { id: 'dark', icon: Moon, label: 'Dark' },
                  { id: 'auto', icon: Settings, label: 'Auto' },
                ].map((item) => (
                  <button 
                    key={item.id}
                    onClick={() => onUpdate('themeMode', item.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                      settings.themeMode === item.id 
                        ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50 text-${settings.primaryColor}-700` 
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                     <item.icon className="w-5 h-5 mb-2" />
                     <span className="text-xs font-medium">{item.label}</span>
                  </button>
                ))}
             </div>
           </section>

           {/* Theme Contrast */}
           <section>
             <h3 className="text-sm font-bold text-slate-800 mb-3">Visual Style</h3>
             <div className="grid grid-cols-2 gap-3">
                <button 
                   onClick={() => onUpdate('themeContrast', 'contrast')}
                   className={`p-3 rounded-xl border-2 text-center text-xs font-medium transition-all ${
                     settings.themeContrast === 'contrast' 
                       ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50 text-${settings.primaryColor}-700` 
                       : 'border-slate-200 text-slate-500 hover:border-slate-300'
                   }`}
                >
                   High Contrast
                </button>
                <button 
                   onClick={() => onUpdate('themeContrast', 'shadow')}
                   className={`p-3 rounded-xl border-2 text-center text-xs font-medium transition-all ${
                     settings.themeContrast === 'shadow' 
                        ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50 text-${settings.primaryColor}-700` 
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                   }`}
                >
                   Soft Shadows
                </button>
             </div>
           </section>

           {/* Custom Theme Color */}
           <section>
              <h3 className="text-sm font-bold text-slate-800 mb-3">Accent Color</h3>
              <div className="grid grid-cols-4 gap-2">
                 {colors.map(c => (
                    <button 
                      key={c} 
                      onClick={() => onUpdate('primaryColor', c)}
                      className={`h-12 rounded-lg border-2 transition-transform hover:scale-105 flex items-center justify-center ${
                         settings.primaryColor === c ? 'border-slate-800 scale-105' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: `var(--color-${c}-500)` }} 
                    >
                      <div className={`w-full h-full rounded-md bg-${c}-500 flex items-center justify-center`}>
                          {settings.primaryColor === c && <CheckCircle2 className="w-5 h-5 text-white drop-shadow-md" />}
                      </div>
                    </button>
                 ))}
              </div>
           </section>
           
           {/* Sidebar Caption (Only if Vertical) */}
           {settings.navLayout === 'vertical' && (
             <section>
               <h3 className="text-sm font-bold text-slate-800 mb-3">Menu Captions</h3>
               <div className="grid grid-cols-2 gap-3">
                   <button 
                     onClick={() => onUpdate('sidebarCaption', true)}
                     className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                       settings.sidebarCaption 
                          ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50` 
                          : 'border-slate-200 hover:border-slate-300'
                     }`}
                   >
                       <span className={`text-xs font-medium ${settings.sidebarCaption ? `text-${settings.primaryColor}-700` : 'text-slate-500'}`}>Show Text</span>
                   </button>

                   <button 
                     onClick={() => onUpdate('sidebarCaption', false)}
                     className={`p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                       !settings.sidebarCaption 
                          ? `border-${settings.primaryColor}-500 bg-${settings.primaryColor}-50` 
                          : 'border-slate-200 hover:border-slate-300'
                     }`}
                   >
                       <span className={`text-xs font-medium ${!settings.sidebarCaption ? `text-${settings.primaryColor}-700` : 'text-slate-500'}`}>Icons Only</span>
                   </button>
               </div>
             </section>
           )}

        </div>
      </div>
    </>
  );
};
