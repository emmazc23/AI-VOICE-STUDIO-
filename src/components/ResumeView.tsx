import { useState } from 'react';
import { maryneCV } from '../data/cvData';
import { Briefcase, GraduationCap, Award, Compass, Languages, Phone, Mail, MapPin, Search } from 'lucide-react';

export default function ResumeView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'experience' | 'education' | 'skills'>('all');

  // Filter skills or experiences
  const filteredExperiences = maryneCV.experiences.filter(exp => 
    exp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (exp.company && exp.company.toLowerCase().includes(searchTerm.toLowerCase())) ||
    exp.description.some(d => d.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredEducation = maryneCV.education.filter(edu => 
    edu.school.toLowerCase().includes(searchTerm.toLowerCase()) ||
    edu.degree.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (edu.details && edu.details.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
      {/* Header and Quick Profile */}
      <div className="p-6 border-b border-slate-50 bg-slate-50/40 relative">
        <div className="flex justify-between items-start gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-800">{maryneCV.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                Master Grande École
              </span>
              <p className="text-sm font-medium text-slate-500">{maryneCV.currentRole}</p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <span className="text-[10px] font-mono tracking-wider font-semibold text-rose-500 uppercase px-2 py-1 rounded bg-rose-50 border border-rose-100">
              Tel Aviv Internship Seek
            </span>
          </div>
        </div>

        {/* Objective */}
        <p className="mt-4 text-xs leading-relaxed text-slate-600 bg-white/80 p-3.5 rounded-xl border border-slate-100 italic">
          "{maryneCV.objective}"
        </p>

        {/* Quick Contact Badges */}
        <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 text-[11px] font-medium text-slate-500">
          <a href={`tel:${maryneCV.contact.phone.replace(/\s+/g, '')}`} className="flex items-center gap-1.5 hover:text-indigo-600 transition-colors">
            <Phone className="w-3.5 h-3.5 text-indigo-500" />
            {maryneCV.contact.phone}
          </a>
          <a href={`mailto:${maryneCV.contact.email}`} className="flex items-center gap-1.5 hover:text-indigo-600 transition-colors">
            <Mail className="w-3.5 h-3.5 text-indigo-500" />
            {maryneCV.contact.email}
          </a>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-indigo-500" />
            {maryneCV.contact.location}
          </span>
        </div>
      </div>

      {/* Navigation and Search */}
      <div className="px-6 py-3 border-b border-slate-50 bg-white/70 backdrop-blur-md flex flex-col sm:flex-row justify-between items-center gap-3">
        {/* Module tabs */}
        <div className="flex bg-slate-50 p-1 rounded-lg w-full sm:w-auto">
          {(['all', 'experience', 'education', 'skills'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-semibold rounded-md transition-all uppercase tracking-wider ${
                activeTab === tab
                  ? 'bg-white shadow-xs text-indigo-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab === 'all' ? 'Tout' : tab === 'experience' ? 'Pratiques' : tab === 'education' ? 'Études' : 'Compétences'}
            </button>
          ))}
        </div>

        {/* Mini Search */}
        <div className="relative w-full sm:w-56">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 focus:bg-white rounded-lg border border-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
          />
        </div>
      </div>

      {/* CV Scroll Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin scrollbar-thumb-slate-200">
        
        {/* Experience Section */}
        {(activeTab === 'all' || activeTab === 'experience') && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
              <Briefcase className="w-4.5 h-4.5 text-indigo-600" />
              <h3 className="text-sm font-semibold tracking-wider text-slate-800 uppercase">Expériences Professionnelles</h3>
            </div>

            {filteredExperiences.length > 0 ? (
              <div className="relative border-l border-indigo-100 pl-4 ml-2.5 space-y-6">
                {filteredExperiences.map((exp, idx) => (
                  <div key={idx} className="relative group">
                    {/* Circle timeline bullet */}
                    <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-indigo-500 border-2 border-white ring-4 ring-indigo-50" />
                    
                    <div className="flex flex-wrap justify-between items-start gap-1">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 transition-colors uppercase">
                          {exp.title}
                        </h4>
                        {exp.company && (
                          <p className="text-[11px] font-bold text-slate-600">
                            {exp.company}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-1.5 py-0.5 rounded-sm text-[9px] font-mono font-semibold bg-indigo-50/50 text-indigo-700 uppercase tracking-wide">
                          {exp.roleType}
                        </span>
                        <p className="text-[10px] text-slate-500 mt-0.5 font-semibold">{exp.duration} | {exp.location}</p>
                      </div>
                    </div>

                    <ul className="mt-2 space-y-1">
                      {exp.description.map((bullet, bIdx) => (
                        <li key={bIdx} className="text-[11px] text-slate-600 leading-relaxed list-disc list-inside">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Aucune expérience ne correspond à cette recherche.</p>
            )}
          </div>
        )}

        {/* Education Section */}
        {(activeTab === 'all' || activeTab === 'education') && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
              <GraduationCap className="w-4.5 h-4.5 text-indigo-600" />
              <h3 className="text-sm font-semibold tracking-wider text-slate-800 uppercase">Formations Académiques</h3>
            </div>

            {filteredEducation.length > 0 ? (
              <div className="relative border-l border-emerald-100 pl-4 ml-2.5 space-y-6">
                {filteredEducation.map((edu, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white ring-4 ring-emerald-50" />
                    
                    <div className="flex flex-wrap justify-between items-start gap-1">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase">{edu.school}</h4>
                        <p className="text-[11px] text-slate-600 font-semibold">{edu.degree}</p>
                      </div>
                      <p className="text-[10px] text-slate-500 font-semibold">{edu.duration}</p>
                    </div>
                    {edu.details && (
                      <p className="text-[10px] italic text-slate-500 mt-1">{edu.details}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Aucune formation ne correspond à cette recherche.</p>
            )}
          </div>
        )}

        {/* Skills & Langs Section */}
        {(activeTab === 'all' || activeTab === 'skills') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Tech Skills */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
                <Award className="w-4.5 h-4.5 text-indigo-600" />
                <h3 className="text-sm font-semibold tracking-wider text-slate-800 uppercase">Compétences</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {maryneCV.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 bg-slate-50 hover:bg-indigo-50 border border-slate-100/80 rounded text-[11px] text-slate-700 font-semibold transition-colors duration-150"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Languages */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
                <Languages className="w-4.5 h-4.5 text-indigo-600" />
                <h3 className="text-sm font-semibold tracking-wider text-slate-800 uppercase">Langues</h3>
              </div>
              <div className="space-y-2">
                {maryneCV.languages.map((lang, idx) => (
                  <div key={idx} className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-slate-800">{lang.name}</span>
                    <span className="font-medium text-indigo-600 bg-indigo-50/50 px-2 py-0.5 rounded font-semibold text-[10px] uppercase">
                      {lang.level}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Associations */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
                <GraduationCap className="w-4.5 h-4.5 text-indigo-600" />
                <h3 className="text-sm font-semibold tracking-wider text-slate-800 uppercase">Vie Associative</h3>
              </div>
              <div className="space-y-3">
                {maryneCV.associations.map((assoc, idx) => (
                  <div key={idx} className="text-[11px]">
                    <div className="flex justify-between items-start font-bold">
                      <span className="text-slate-800">{assoc.role}</span>
                      <span className="text-[10px] text-slate-500 font-semibold">{assoc.duration}</span>
                    </div>
                    <p className="text-slate-600 font-semibold mt-0.5">{assoc.organization}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interests & Leisure */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
                <Compass className="w-4.5 h-4.5 text-indigo-600" />
                <h3 className="text-sm font-semibold tracking-wider text-slate-800 uppercase">Centres d’intérêt</h3>
              </div>
              <div className="space-y-3">
                {maryneCV.interests.map((interest, idx) => (
                  <div key={idx} className="text-[11px]">
                    <span className="font-bold text-slate-800 uppercase tracking-wide block">
                      {interest.name === 'Voyages' ? '✈️ Voyages' : interest.name === 'Sports' ? '🧘 Sports' : '🎹 Musique'}
                    </span>
                    <p className="text-slate-600 mt-0.5 italic">{interest.details}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
