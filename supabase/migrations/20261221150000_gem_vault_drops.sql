-- Gem rewards, step 15: weekly Vault drops.
--  * get_vault() also returns next_drop: the opening time of the next live set that has not opened yet ("Next drop Monday 4 Jan").
--  * admin_vault_overview() also returns each card's content so an admin can read it before setting a set live.
--  * Four new sets (weeks of 4, 11, 18 and 25 January 2027) are created as DRAFTS for review. Nothing is visible to players
--    until an admin sets a set live at /admin/gems. A live set with a future start date stays hidden until Monday 00:00 Lagos.
-- Applied to production with apply_migration as "gem_vault_drops"; this file is the same SQL.

do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.get_vault()'::regprocedure); d0 := d;
  d := replace(d, '''wallet'', public.get_wallet(), ''sets''', '''wallet'', public.get_wallet(), ''next_drop'', (select min(s2.week_start) from public.vault_sets s2 where s2.status = ''live'' and s2.week_start > now()), ''sets''');
  if d = d0 then raise exception 'get_vault: replacement did not apply'; end if;
  execute d;

  d := pg_get_functiondef('public.admin_vault_overview()'::regprocedure); d0 := d;
  d := replace(d, '''unlocks'', (select count(*) from public.vault_unlocks u where u.card_id = c.id)) order by c.position)',
    '''unlocks'', (select count(*) from public.vault_unlocks u where u.card_id = c.id), ''detail'', case c.kind when ''word'' then (select w2.definition || '' | e.g. '' || w2.example_sentence from public.words w2 where w2.id = c.ref_id) else (select f2.context_line || '' | '' || f2.bullet_1 || '' | '' || f2.bullet_2 || '' | '' || f2.bullet_3 || '' | '' || f2.bullet_4 from public.facts f2 where f2.id = c.ref_id) end) order by c.position)');
  if d = d0 then raise exception 'admin_vault_overview: replacement did not apply'; end if;
  execute d;
end $mig$;

do $seed$
declare v_admin uuid; sets jsonb; s jsonb;
begin
  select user_id into v_admin from public.admins limit 1;
  if v_admin is null then raise exception 'No admin to attribute the drafts to'; end if;
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  sets := $j$[
  {"title":"Sound and silence","week":"2027-01-03T23:00:00Z","cards":[
    {"kind":"word","teaser":"Sweet and soothing to hear.","word":{"word":"Dulcet","definition":"Sweet and soothing, especially of a sound or voice.","example":"Her dulcet voice calmed the crying baby at once.","pronunciation":"DUL-sit"}},
    {"kind":"word","teaser":"Someone who says very little.","word":{"word":"Taciturn","definition":"Saying very little and not inclined to chat.","example":"The taciturn gateman nodded but never joined the neighbours' gossip.","pronunciation":"TASS-ih-turn"}},
    {"kind":"word","teaser":"What a bus stop sounds like at its loudest.","word":{"word":"Cacophony","definition":"A harsh, jumbled mix of loud sounds.","example":"Horns, hawkers and generators made a cacophony at the bus stop.","pronunciation":"kuh-KOF-uh-nee"}},
    {"kind":"word","teaser":"The softest sound in the language.","word":{"word":"Susurrus","definition":"A soft, whispering or rustling sound.","example":"A susurrus of dry leaves told her the harmattan wind was coming.","pronunciation":"soo-SUR-us"}},
    {"kind":"fact","teaser":"A place that is not what it used to be.","fact":{"hook":"The Sahara was green, with lakes and grassland, only about 6,000 years ago.","context":"Between roughly 14,500 and 5,000 years ago, stronger monsoon rains turned much of North Africa into grassland dotted with lakes.","bullets":["Scientists call this time the African Humid Period.","Small changes in Earth's tilt and orbit shifted the monsoon rains, and the region dried out into desert.","Rock paintings in the desert show cattle, giraffes and even swimmers.","Ancient lake beds and dried river channels still lie under the sand."],"topic":"Africa","quiz":[
      {"question":"What is the time when the Sahara was green called?","correct":"The African Humid Period","wrong":["The Ice Age","The Harmattan Era","The Great Flood"]},
      {"question":"What do some Sahara rock paintings show?","correct":"Cattle, giraffes and swimmers","wrong":["Only camels","Only mountains","Modern cars"]}]}}]},
  {"title":"Hard heads","week":"2027-01-10T23:00:00Z","cards":[
    {"kind":"word","teaser":"Hard to manage and will not be told.","word":{"word":"Refractory","definition":"Stubborn and hard to manage or control.","example":"The refractory goat broke the rope for the third time.","pronunciation":"rih-FRAK-tuh-ree"}},
    {"kind":"word","teaser":"Will not budge, ever.","word":{"word":"Intransigent","definition":"Refusing to change your position or to compromise.","example":"Both sides stayed intransigent, so the meeting ended with no deal.","pronunciation":"in-TRAN-sih-junt"}},
    {"kind":"word","teaser":"Harder than stone, in its opinions.","word":{"word":"Obdurate","definition":"Stubbornly refusing to change your mind or feelings.","example":"The obdurate landlord would not lower the rent, however politely they asked.","pronunciation":"OB-dyoo-rit"}},
    {"kind":"word","teaser":"Holds on and will not let go.","word":{"word":"Pertinacious","definition":"Holding firmly to a goal or belief, often to the point of stubbornness.","example":"A pertinacious reporter, she asked the same question until she got an answer.","pronunciation":"per-tih-NAY-shus"}},
    {"kind":"fact","teaser":"How a country moved its government.","fact":{"hook":"Lagos was Nigeria's capital until 1991, when Abuja took over.","context":"Abuja was planned from scratch in the 1970s to be a central capital, and the government moved there on 12 December 1991.","bullets":["The decision to build a new capital was taken in 1976.","Abuja sits near the middle of the country, which was meant to make it fair to every region.","Lagos stayed the country's biggest city and main commercial centre.","Zuma Rock, a huge rock rising beside the road near Abuja, is a well-known landmark of the capital area."],"topic":"History","quiz":[
      {"question":"Which city was Nigeria's capital until 1991?","correct":"Lagos","wrong":["Kano","Ibadan","Port Harcourt"]},
      {"question":"When did the government officially move to Abuja?","correct":"1991","wrong":["1960","1976","2001"]}]}}]},
  {"title":"Fine minds","week":"2027-01-17T23:00:00Z","cards":[
    {"kind":"word","teaser":"Wisdom with good judgement.","word":{"word":"Sagacious","definition":"Wise, with sound judgement.","example":"The sagacious old chief listened to everyone before he spoke.","pronunciation":"suh-GAY-shus"}},
    {"kind":"word","teaser":"Has read it all, and remembers it.","word":{"word":"Erudite","definition":"Having or showing deep knowledge gained from much reading and study.","example":"Her erudite lecture on Yoruba proverbs had the students taking notes.","pronunciation":"ER-yoo-dite"}},
    {"kind":"word","teaser":"Good at many unrelated things.","word":{"word":"Polymath","definition":"A person with deep knowledge in many different fields.","example":"Uncle Femi, a doctor, a poet and a chess master, is a true polymath.","pronunciation":"POL-ee-math"}},
    {"kind":"word","teaser":"Learned it all without a teacher.","word":{"word":"Autodidact","definition":"A person who has taught themselves.","example":"An autodidact, he learned coding from free videos at the cafe.","pronunciation":"AW-toh-DY-dakt"}},
    {"kind":"fact","teaser":"A record-breaker that few people expect.","fact":{"hook":"Antarctica is the world's largest desert.","context":"A desert is defined by how little rain or snow falls, not by heat, and Antarctica is both the coldest and one of the driest places on Earth.","bullets":["Most of the interior gets only a few centimetres of snow-equivalent a year.","Antarctica holds about 90 percent of the world's ice.","The McMurdo Dry Valleys are almost free of snow and ice, which is rare on the continent.","The Sahara is the largest hot desert, but Antarctica is far bigger."],"topic":"Geography","quiz":[
      {"question":"What is the world's largest desert?","correct":"Antarctica","wrong":["The Sahara","The Gobi","The Arabian Desert"]},
      {"question":"What makes a place a desert?","correct":"How little rain or snow falls","wrong":["How hot it is","How much sand it has","How far it is from the sea"]}]}}]},
  {"title":"Odds and ends","week":"2027-01-24T23:00:00Z","cards":[
    {"kind":"word","teaser":"Light as a spider's web.","word":{"word":"Gossamer","definition":"Something very light, thin and delicate, like a spider's web.","example":"A gossamer veil of mist hung over the river at dawn.","pronunciation":"GOSS-uh-mer"}},
    {"kind":"word","teaser":"A very specific way to throw things out.","word":{"word":"Defenestrate","definition":"To throw someone or something out of a window.","example":"In a fit of rage, he threatened to defenestrate the noisy old fan.","pronunciation":"dee-FEN-ih-strayt"}},
    {"kind":"word","teaser":"Remember the good old days?","word":{"word":"Halcyon","definition":"Peaceful and happy, often used of a time in the past.","example":"She recalled the halcyon days of her childhood holidays in the village.","pronunciation":"HAL-see-un"}},
    {"kind":"word","teaser":"Life's ups and downs, in one word.","word":{"word":"Vicissitude","definition":"A change of fortune; the ups and downs of life (usually plural: vicissitudes).","example":"Through every vicissitude of the business, the family stayed close.","pronunciation":"vih-SIS-ih-tyood"}},
    {"kind":"fact","teaser":"A very long line, made of trees.","fact":{"hook":"Africa is planting a Great Green Wall across the Sahel.","context":"The African Union launched the project in 2007 to hold back the desert and restore land for farming.","bullets":["It is planned to stretch about 8,000 kilometres, from Senegal in the west to Djibouti in the east.","It is not one straight wall of trees but a patchwork of restored land, farms and trees.","Nigeria is one of the countries taking part.","The aim is to fight desertification and create jobs."],"topic":"Africa","quiz":[
      {"question":"What is the Great Green Wall meant to fight?","correct":"Desertification","wrong":["Flooding","Air pollution","Locust swarms"]},
      {"question":"Roughly how long is it planned to be?","correct":"About 8,000 km","wrong":["About 800 km","About 80,000 km","About 80 km"]}]}}]}
  ]$j$::jsonb;

  for s in select * from jsonb_array_elements(sets) loop
    perform public.admin_vault_create_set(s ->> 'title', (s ->> 'week')::timestamptz, s -> 'cards');
  end loop;
end $seed$;
