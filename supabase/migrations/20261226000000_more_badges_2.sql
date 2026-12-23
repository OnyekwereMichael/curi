-- Fifteen more achievements, easy to very long-term. No XP, like the last batch.
insert into public.badges (key, name, kind, threshold, param, color, xp) values
  -- easier
  ('friends-1',     'First friend',       'friends',    1,   null,      'ink',   0),
  ('challenge-1',   'Challenge accepted', 'challenges', 1,   null,      'ember', 0),
  ('reviews-10',    'Memory jog',         'reviews',    10,  null,      'moss',  0),
  ('words-25',      'Word explorer',      'words',      25,  null,      'moss',  0),
  ('animal-fan',    'Animal lover',       'topic',      3,   'Animals', 'moss',  0),
  ('history-fan',   'History buff',       'topic',      3,   'History', 'ink',   0),
  -- medium
  ('science-fan',   'Science whiz',       'topic',      5,   'Science', 'ink',   0),
  ('duels-10',      'Duel regular',       'duels',      10,  null,      'moss',  0),
  ('friends-10',    'Popular',            'friends',    10,  null,      'gold',  0),
  ('challenge-30',  'Challenge pro',      'challenges', 30,  null,      'gold',  0),
  ('perfect-30',    'Perfectionist',      'perfect',    30,  null,      'gold',  0),
  -- hard
  ('quizzes-100',   'Quiz legend',        'quizzes',    100, null,      'gold',  0),
  ('mastered-100',  'Grand master',       'mastered',   100, null,      'gold',  0),
  ('days-100',      'Devoted',            'days',       100, null,      'ember', 0),
  ('streak-365',    'Full year',          'streak',     365, null,      'ember', 0)
on conflict (key) do nothing;
