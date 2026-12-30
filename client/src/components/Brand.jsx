import {
  siAirbnb,
  siAtlassian,
  siDropbox,
  siFramer,
  siGithub,
  siLinear,
  siNotion,
  siSpotify,
  siStripe,
  siSupabase,
  siVercel,
} from 'simple-icons';

const brands = {
  airbnb: [siAirbnb, '#ff5262'],
  atlassian: [siAtlassian, '#146eef'],
  dropbox: [siDropbox, '#0061ff'],
  framer: [siFramer, '#131416'],
  github: [siGithub, '#18191d'],
  linear: [siLinear, '#5d60da'],
  notion: [siNotion, '#121214'],
  spotify: [siSpotify, '#1ed760'],
  stripe: [siStripe, '#645bff'],
  supabase: [siSupabase, '#3cc98f'],
  vercel: [siVercel, '#171719'],
};

export function Brand({ company }) {
  const name = company.trim().toLowerCase();
  const [icon, color] = Object.hasOwn(brands, name) ? brands[name] : [];
  let graphic = company.slice(0, 1).toUpperCase();
  if (name === 'figma')
    graphic = (
      <svg viewBox="0 0 20 30" height="27">
        <path fill="#f24e1e" d="M5 0H10V10H5A5 5 0 0 1 5 0" />
        <path fill="#ff7262" d="M10 0H15A5 5 0 0 1 15 10H10Z" />
        <path fill="#a259ff" d="M5 10H10V20H5A5 5 0 0 1 5 10" />
        <circle cx="15" cy="15" r="5" fill="#1abcfe" />
        <path fill="#0acf83" d="M5 20H10V25A5 5 0 1 1 5 20" />
      </svg>
    );
  else if (icon)
    graphic = (
      <svg width="26" height="26" viewBox="0 0 24 24" fill={color}>
        <path d={icon.path} />
      </svg>
    );
  return (
    <span className={'brand ' + (icon || name === 'figma' ? 'known' : '')} aria-hidden="true">
      {graphic}
    </span>
  );
}
