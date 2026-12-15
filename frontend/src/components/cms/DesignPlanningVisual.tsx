import MediaImage from '@/components/ui/media-image';
import { safeHref } from '@/lib/richtext-normalizer';
import type { KindergartenPlanningVisualKey } from './kindergarten-config';

export interface DesignPlanningVisualProps {
  visualKey: KindergartenPlanningVisualKey;
  title: string;
  image?: string;
}

function renderArchitecturalDiagram(visualKey: KindergartenPlanningVisualKey, title: string) {
  if (visualKey === 'floor-plans') {
    return (
      <div className="kg-blueprint-board">
        <div className="kg-blueprint-bar">
          <span>Example floor plan</span>
          <span>Not to scale</span>
        </div>
        <svg
          className="kg-blueprint-svg"
          viewBox="0 0 440 280"
          role="img"
          aria-label={`Illustrative kindergarten floor plan for ${title}`}
        >
          <defs>
            <pattern id="kg-cad-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(26,43,73,0.08)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="440" height="280" rx="14" fill="#fbfbf9" />
          <rect x="0" y="0" width="440" height="280" rx="14" fill="url(#kg-cad-grid)" />

          {/* Outer Classroom Structural Walls */}
          <rect
            x="24"
            y="24"
            width="392"
            height="232"
            rx="8"
            fill="#ffffff"
            stroke="#1a2b49"
            strokeWidth="3.5"
          />

          {/* Zone 1: Reading Corner */}
          <rect x="34" y="34" width="128" height="104" rx="8" fill="#dceaf7" stroke="#7aa6d2" strokeWidth="1.5" />
          <circle cx="98" cy="86" r="24" fill="#ffffff" stroke="#7aa6d2" strokeDasharray="4 3" strokeWidth="1.5" />
          <text x="98" y="54" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a2b49">
            READING ALCOVE
          </text>
          <text x="98" y="90" textAnchor="middle" fontSize="9" fontWeight="600" fill="#525f75">
            Acoustic Nook
          </text>

          {/* Zone 2: Wet Art & Sink Studio */}
          <rect x="34" y="148" width="128" height="98" rx="8" fill="#d4ebe0" stroke="#6aa98e" strokeWidth="1.5" />
          <rect x="46" y="198" width="38" height="36" rx="4" fill="#ffffff" stroke="#6aa98e" strokeWidth="1.5" />
          <rect x="92" y="198" width="58" height="36" rx="4" fill="#ffffff" stroke="#6aa98e" strokeWidth="1.5" />
          <text x="98" y="170" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a2b49">
            ART &amp; WET ZONE
          </text>

          {/* Central Circulation Axis */}
          <path
            d="M 176 38 L 176 242 M 176 140 L 284 140"
            stroke="#0057a8"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <rect x="192" y="42" width="84" height="72" rx="10" fill="#fef5d4" stroke="#e2b92a" strokeWidth="1.5" />
          <text x="234" y="75" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a2b49">
            CIRCLE TIME
          </text>
          <text x="234" y="90" textAnchor="middle" fontSize="9" fontWeight="600" fill="#525f75">
            Gathering space
          </text>

          {/* Zone 3: Guided Group Tables */}
          <rect x="192" y="156" width="96" height="90" rx="8" fill="#f6f4ee" stroke="#c7bfb0" strokeWidth="1.5" />
          <circle cx="222" cy="202" r="14" fill="#ffffff" stroke="#1a2b49" strokeWidth="1.5" />
          <circle cx="262" cy="202" r="14" fill="#ffffff" stroke="#1a2b49" strokeWidth="1.5" />
          <text x="240" y="176" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a2b49">
            GROUP TABLES
          </text>

          {/* Zone 4: Active Play & Discovery */}
          <rect x="300" y="34" width="106" height="148" rx="8" fill="#e6eaf0" stroke="#8596b3" strokeWidth="1.5" />
          <rect x="316" y="68" width="74" height="46" rx="8" fill="#ffffff" stroke="#8596b3" strokeWidth="1.5" />
          <text x="353" y="54" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a2b49">
            DISCOVERY LAB
          </text>
          <text x="353" y="95" textAnchor="middle" fontSize="9" fontWeight="600" fill="#525f75">
            Soft Play / STEM
          </text>

          {/* Entry Door Swing + Clearance Label */}
          <path d="M 326 256 A 32 32 0 0 1 358 224 L 358 256" fill="rgba(246,207,70,0.22)" stroke="#1a2b49" strokeWidth="1.8" />
          <rect x="366" y="218" width="38" height="24" rx="4" fill="#1a2b49" />
          <text x="385" y="233" textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffffff">
            ENTRY
          </text>
        </svg>
      </div>
    );
  }

  if (visualKey === 'classroom-layouts') {
    return (
      <div className="kg-blueprint-board">
        <div className="kg-blueprint-bar">
          <span>Classroom Activity Flow</span>
          <span>4-Zone Hub</span>
        </div>
        <svg
          className="kg-blueprint-svg"
          viewBox="0 0 440 280"
          role="img"
          aria-label={`Modular classroom activity zoning layout diagram for ${title}`}
        >
          <rect x="0" y="0" width="440" height="280" rx="14" fill="#f6f4ee" />
          {/* Sightline rays */}
          <path
            d="M 220 140 L 96 66 M 220 140 L 344 66 M 220 140 L 96 214 M 220 140 L 344 214"
            stroke="rgba(26,43,73,0.18)"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          {/* Perimeter zone pods */}
          <rect x="28" y="26" width="154" height="90" rx="16" fill="#dceaf7" stroke="#ffffff" strokeWidth="3" />
          <text x="105" y="66" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1a2b49">
            Quiet Story Corner
          </text>
          <text x="105" y="84" textAnchor="middle" fontSize="9.5" fill="#525f75">
            Front-facing shelves
          </text>

          <rect x="258" y="26" width="154" height="90" rx="16" fill="#d4ebe0" stroke="#ffffff" strokeWidth="3" />
          <text x="335" y="66" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1a2b49">
            Creative Atelier
          </text>
          <text x="335" y="84" textAnchor="middle" fontSize="9.5" fill="#525f75">
            Wipe-clean craft bay
          </text>

          <rect x="28" y="164" width="154" height="90" rx="16" fill="#fef0b8" stroke="#ffffff" strokeWidth="3" />
          <text x="105" y="204" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1a2b49">
            Active Movement
          </text>
          <text x="105" y="222" textAnchor="middle" fontSize="9.5" fill="#525f75">
            Cushioned play deck
          </text>

          <rect x="258" y="164" width="154" height="90" rx="16" fill="#e6eaf0" stroke="#ffffff" strokeWidth="3" />
          <text x="335" y="204" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1a2b49">
            Discovery &amp; Sensory
          </text>
          <text x="335" y="222" textAnchor="middle" fontSize="9.5" fill="#525f75">
            Eye-level trays
          </text>

          {/* Center teacher observation & group hub */}
          <circle cx="220" cy="140" r="50" fill="#1a2b49" stroke="#ffffff" strokeWidth="5" />
          <text x="220" y="136" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
            CLEAR
          </text>
          <text x="220" y="152" textAnchor="middle" fontSize="10" fontWeight="600" fill="#f6cf46">
            SIGHTLINES
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="kg-blueprint-board">
      <div className="kg-blueprint-bar">
        <span>3D Studio Concept · Pre-Build Review</span>
        <span>Material + Light</span>
      </div>
      <svg
        className="kg-blueprint-svg"
        viewBox="0 0 440 280"
        role="img"
        aria-label={`Isometric 3D classroom concept visualisation for ${title}`}
      >
        <rect x="0" y="0" width="440" height="280" rx="14" fill="#fbfbf9" />
        {/* Isometric floor slab */}
        <polygon points="220,248 402,158 220,68 38,158" fill="#f6f4ee" stroke="#d9d1c2" strokeWidth="2" />
        {/* Left acoustic wall */}
        <polygon points="38,158 220,68 220,24 38,114" fill="#dceaf7" stroke="#b6cde4" strokeWidth="1.5" />
        {/* Right timber & sunlit window wall */}
        <polygon points="220,68 402,158 402,114 220,24" fill="#f9e69f" stroke="#e4c864" strokeWidth="1.5" />
        {/* Birch shelving blocks along left wall */}
        <polygon points="74,142 138,110 138,88 74,120" fill="#d9b589" stroke="#9d7b52" strokeWidth="1.2" />
        <polygon points="138,110 158,120 158,98 138,88" fill="#c39a6b" stroke="#9d7b52" strokeWidth="1.2" />
        {/* Circular sensory rug */}
        <ellipse cx="222" cy="166" rx="64" ry="30" fill="#d4ebe0" stroke="#7eb69c" strokeWidth="1.5" />
        {/* Child-scale round table & stools */}
        <ellipse cx="222" cy="156" rx="28" ry="13" fill="#ffffff" stroke="#1a2b49" strokeWidth="1.8" />
        <circle cx="188" cy="166" r="7" fill="#f6cf46" />
        <circle cx="256" cy="166" r="7" fill="#f6cf46" />
        <circle cx="222" cy="180" r="7" fill="#1a2b49" />
        {/* Floating finish swatch chips */}
        <rect x="24" y="20" width="122" height="44" rx="10" fill="#ffffff" stroke="#e6eaf0" strokeWidth="1.5" />
        <circle cx="44" cy="42" r="9" fill="#d9b589" />
        <circle cx="68" cy="42" r="9" fill="#dceaf7" />
        <circle cx="92" cy="42" r="9" fill="#d4ebe0" />
        <circle cx="116" cy="42" r="9" fill="#f6cf46" />
      </svg>
    </div>
  );
}

export function DesignPlanningVisual({ visualKey, title, image }: DesignPlanningVisualProps) {
  const fallback = visualKey === 'philosophy' ? '/images/kindergarten/process-classroom.jpg'
    : visualKey === 'curriculum' ? '/images/kindergarten/zone-reading.jpg' : null;
  const safeImageSrc = (image && safeHref(image)) || fallback;

  if (safeImageSrc) {
    return (
      <div className="kg-planning-visual-frame">
        <MediaImage
          src={safeImageSrc}
          alt={`${title} — Design & Planning showcase`}
          loading="lazy"
        />
      </div>
    );
  }

  return renderArchitecturalDiagram(visualKey, title);
}
