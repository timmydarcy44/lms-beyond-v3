-- Add NTC Product Builder (and align médico-social already used in app code).

alter table public.cfa_applications
  drop constraint if exists cfa_applications_specialization_check;

alter table public.cfa_applications
  add constraint cfa_applications_specialization_check check (
    specialization in (
      'ai_business',
      'sport_business',
      'real_estate',
      'product_builder',
      'retail_experience',
      'merchandising',
      'luxury_premium',
      'sport_retail',
      'ai_management',
      'business_performance',
      'transition_innovation',
      'growth_acquisition',
      'entrepreneurship',
      'international_business',
      'strategic_partnerships',
      'rpms_medico_social',
      'sama_medico_social'
    )
  );
