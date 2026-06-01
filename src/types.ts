export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  audioUrl?: string;
  isAudioPlaying?: boolean;
}

export interface ExperienceItem {
  title: string;
  company?: string;
  duration: string;
  location: string;
  roleType: 'Alternance' | 'Stage' | 'Freelance' | 'Autre';
  description: string[];
}

export interface AcademicItem {
  school: string;
  degree: string;
  duration: string;
  details?: string;
}

export interface AssociationItem {
  role: string;
  organization: string;
  duration: string;
}

export interface CVData {
  name: string;
  currentRole: string;
  objective: string;
  contact: {
    phone: string;
    email: string;
    location: string;
  };
  experiences: ExperienceItem[];
  education: AcademicItem[];
  skills: string[];
  associations: AssociationItem[];
  languages: { name: string; level: string }[];
  interests: { name: string; icon: string; details: string }[];
}
