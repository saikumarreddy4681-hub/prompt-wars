import { motion } from 'framer-motion';
import { Crown, User, GraduationCap, Award } from 'lucide-react';
import { TEAM_MEMBERS, PROJECT_INFO } from '../config/teamConfig';

export default function TeamSection({ showHeader = true, showUniversityBanner = true }) {
  return (
    <div className="space-y-8">
      {showHeader && (
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/35 text-[#22D3EE] text-[11px] font-semibold uppercase tracking-wider mb-3">
            Our Team • {PROJECT_INFO.hackathon}
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mb-3">
            Meet the Minds Behind the Detective
          </h2>
          <p className="text-sm text-[#94A3B8]">
            {PROJECT_INFO.teamSummary} Built at{' '}
            <span className="text-[#F8FAFC] font-medium">{PROJECT_INFO.university}</span>.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {TEAM_MEMBERS.map((member, idx) => (
          <motion.div
            key={member.registrationNumber}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: idx * 0.05 }}
            className={`rounded-2xl p-5 transition-all relative overflow-hidden ${
              member.isLeader
                ? 'glass-card-strong border-[#22C55E]/40 shadow-lg shadow-[#22C55E]/10'
                : 'glass-card hover:border-[#3B82F6]/40'
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display font-bold text-sm border ${
                    member.isLeader
                      ? 'bg-gradient-to-br from-[#22C55E]/30 to-[#22D3EE]/20 border-[#22C55E]/50 text-[#22C55E]'
                      : 'bg-gradient-to-br from-[#3B82F6]/25 to-[#8B5CF6]/20 border-[#3B82F6]/35 text-[#22D3EE]'
                  }`}
                >
                  {member.initials}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#F8FAFC] leading-snug">{member.name}</h3>
                  <div className="text-xs font-mono text-[#94A3B8] mt-0.5">{member.registrationNumber}</div>
                </div>
              </div>
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  member.isLeader
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'bg-slate-800/80 text-[#94A3B8]'
                }`}
              >
                {member.isLeader ? <Crown className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                  member.isLeader
                    ? 'bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E]'
                    : 'bg-slate-800/80 border border-slate-700 text-slate-300'
                }`}
              >
                {member.role}
              </span>
              <span className="text-[11px] text-[#94A3B8]">Aurora University</span>
            </div>
          </motion.div>
        ))}
      </div>

      {showUniversityBanner && (
        <div className="glass-card rounded-2xl p-6 text-center border border-[#3B82F6]/20">
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#94A3B8] mb-2">
            <span className="inline-flex items-center gap-1.5 text-[#F8FAFC] font-semibold">
              <GraduationCap className="w-4 h-4 text-[#22D3EE]" />
              {PROJECT_INFO.university}
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1.5 text-[#8B5CF6] font-semibold">
              <Award className="w-4 h-4" />
              {PROJECT_INFO.hackathon}
            </span>
          </div>
          <p className="text-sm italic text-[#22D3EE]">&ldquo;{PROJECT_INFO.tagline}&rdquo;</p>
        </div>
      )}
    </div>
  );
}
