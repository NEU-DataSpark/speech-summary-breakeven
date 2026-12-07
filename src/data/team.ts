export interface TeamMember {
  id: string;
  name: string;
  role: string;
  affiliation: string;
  github?: {
    handle: string;
    url: string;
  };
  avatarPath?: string;
  avatarAlt?: string;
  initials: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'ladityarsa-ilyankusuma',
    name: 'Ladityarsa Ilyankusuma',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'IanKuzuma',
      url: 'https://github.com/IanKuzuma',
    },
    avatarPath: '/avatars/iankuzuma.png',
    avatarAlt: 'GitHub profile portrait of Ladityarsa Ilyankusuma (@IanKuzuma)',
    initials: 'LI',
  },
  {
    id: 'billy-saputra',
    name: 'Billy Saputra',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'Billysap',
      url: 'https://github.com/Billysap',
    },
    avatarPath: '/avatars/billysap.png',
    avatarAlt: 'GitHub profile portrait of Billy Saputra (@Billysap)',
    initials: 'BS',
  },
  {
    id: 'vinatha-viswanathan',
    name: 'Vinatha Viswanathan',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'VinathaViswanathan',
      url: 'https://github.com/VinathaViswanathan',
    },
    avatarPath: '/avatars/vinathaviswanathan.png',
    avatarAlt: 'GitHub avatar for Vinatha Viswanathan (@VinathaViswanathan)',
    initials: 'VV',
  },
  {
    id: 'kun-yu',
    name: 'Kun Yu',
    role: 'Researcher',
    affiliation: 'Northeastern University',
    github: {
      handle: 'newbe36524',
      url: 'https://github.com/newbe36524',
    },
    avatarPath: '/avatars/newbe36524.png',
    avatarAlt: 'GitHub profile portrait of Kun Yu (@newbe36524)',
    initials: 'KY',
  },
];

export const STUDY_ADVISOR: TeamMember = {
  id: 'ruidong-ma',
  name: 'Ruidong Ma',
  role: 'Advisor',
  affiliation: 'Northeastern University',
  initials: 'RM',
};
