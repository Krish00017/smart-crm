import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  Tag,
  GitBranch,
  XCircle,
  FileText,
  Zap,
  Star,
  Mail,
  Inbox,
  User,
  MessageCircle
} from 'lucide-react';
import clsx from 'clsx';

// Setting pages
import TagsSettings from './settings/TagsSettings';
import StagesSettings from './settings/StagesSettings';
import LostReasonsSettings from './settings/LostReasonsSettings';
import TemplatesSettings from './settings/TemplatesSettings';
import AutomationSettings from './settings/AutomationSettings';
import ScoringSettings from './settings/ScoringSettings';
import EmailSettings from './settings/EmailSettings';
import LeadCaptureSettings from './settings/LeadCaptureSettings';
import ProfileSettings from './settings/ProfileSettings';
import WhatsAppSettings from './settings/WhatsAppSettings';

const settingsNav = [
  { name: 'Profile', href: '/settings/profile', icon: User },
  { name: 'Tags', href: '/settings/tags', icon: Tag },
  { name: 'Stages', href: '/settings/stages', icon: GitBranch },
  { name: 'Lost Reasons', href: '/settings/lost-reasons', icon: XCircle },
  { name: 'Templates', href: '/settings/templates', icon: FileText },
  { name: 'Automation', href: '/settings/automation', icon: Zap },
  { name: 'Lead Scoring', href: '/settings/scoring', icon: Star },
  { name: 'Email Config', href: '/settings/email', icon: Mail },
  { name: 'WhatsApp', href: '/settings/whatsapp', icon: MessageCircle },
  { name: 'Lead Capture', href: '/settings/lead-capture', icon: Inbox }
];

export default function Settings() {
  const location = useLocation();

  return (
    <div className="flex gap-6">
      {/* Settings navigation */}
      <div className="w-64 flex-shrink-0">
        <h1 className="text-2xl font-semibold text-gray-900 mb-6">Settings</h1>
        <nav className="space-y-1">
          {settingsNav.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={clsx(
                  'flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <item.icon size={18} className="mr-3" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Settings content */}
      <div className="flex-1 min-w-0">
        <Routes>
          <Route index element={<ProfileSettings />} />
          <Route path="profile" element={<ProfileSettings />} />
          <Route path="tags" element={<TagsSettings />} />
          <Route path="stages" element={<StagesSettings />} />
          <Route path="lost-reasons" element={<LostReasonsSettings />} />
          <Route path="templates" element={<TemplatesSettings />} />
          <Route path="automation" element={<AutomationSettings />} />
          <Route path="scoring" element={<ScoringSettings />} />
          <Route path="email" element={<EmailSettings />} />
          <Route path="whatsapp" element={<WhatsAppSettings />} />
          <Route path="lead-capture" element={<LeadCaptureSettings />} />
        </Routes>
      </div>
    </div>
  );
}
