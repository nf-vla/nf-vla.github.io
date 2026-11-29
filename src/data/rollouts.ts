/*
 * The rollout clips shown on the page: a hand-picked few of the evaluation videos.
 * `source` is the clip's path inside the folder of raw evaluation videos. To swap a clip,
 * change its `source` (and `task`), then run `npm run rollouts -- <path to that folder>`
 * to re-encode public/static/videos/<id>.mp4 and its poster.
 */
export interface Rollout {
  /** File name under public/static/videos, without the extension. */
  id: string;
  /** The suite or perturbation the clip stands for. */
  label: string;
  /** The task, as LIBERO words it. */
  task: string;
  source: string;
}

/**
 * Whether the episode succeeded, read from the clip's own file name (`…_success.mp4`) or
 * folder (`…/failure/…`), so the mark on the page cannot drift from the clip it sits on.
 */
export const outcomeOf = (rollout: Rollout): 'success' | 'failure' => {
  const match = rollout.source.match(/[/_](success|failure)(?:\/|\.mp4$)/);
  if (!match) throw new Error(`Cannot tell whether this episode succeeded: ${rollout.source}`);
  return match[1] as 'success' | 'failure';
};

/** One successful episode from each LIBERO suite. */
export const libero = [
  {
    id: 'libero-spatial',
    label: 'Spatial',
    task: 'Pick up the black bowl in the top drawer of the wooden cabinet and place it on the plate',
    source: 'libero/libero_spatial/pick_up_the_black_bowl_in_the_top_drawer_of_the_wo_ep0_success.mp4',
  },
  {
    id: 'libero-object',
    label: 'Object',
    task: 'Pick up the ketchup and place it in the basket',
    source: 'libero/libero_object/pick_up_the_ketchup_and_place_it_in_the_basket_ep0_success.mp4',
  },
  {
    id: 'libero-goal',
    label: 'Goal',
    task: 'Open the top drawer and put the bowl inside',
    source: 'libero/libero_goal/open_the_top_drawer_and_put_the_bowl_inside_ep0_success.mp4',
  },
  {
    id: 'libero-long',
    label: 'Long',
    task: 'Put the yellow and white mug in the microwave and close it',
    source: 'libero/libero_10/put_the_yellow_and_white_mug_in_the_microwave_and__ep0_success.mp4',
  },
] satisfies Rollout[];

/** One successful episode under each LIBERO-Plus perturbation, in the chart's column order. */
export const liberoPlus = [
  {
    id: 'plus-camera',
    label: 'Camera viewpoint',
    task: 'Pick up the milk and place it in the basket',
    source: 'libero-plus/camera_viewpoints/success/libero_object__pick_up_the_milk_and_place_it_in_the_basket_view_317_15_100_0_0_initstate_0.mp4',
  },
  {
    id: 'plus-robot',
    label: 'Robot initial state',
    task: 'Pick up the black bowl on the wooden cabinet and place it on the plate',
    source: 'libero-plus/robot_initial_states/success/libero_spatial__pick_up_the_black_bowl_on_the_wooden_cabinet_and_place_it_on_the_plate_view_0_0_100_0_0_initstate_290.mp4',
  },
  {
    id: 'plus-language',
    label: 'Language instruction',
    task: 'Put the white mug on the plate and put the chocolate pudding to the right of the plate',
    source: 'libero-plus/language_instructions/success/libero_10__LIVING_ROOM_SCENE6_put_the_white_mug_on_the_plate_and_put_the_chocolate_pudding_to_the_right_of_the_plate_language_23_view_0_0_100_0_0_initstate_0.mp4',
  },
  {
    id: 'plus-light',
    label: 'Light condition',
    task: 'Put the black bowl in the bottom drawer of the cabinet and close it',
    source: 'libero-plus/light_conditions/success/libero_10__KITCHEN_SCENE4_put_the_black_bowl_in_the_bottom_drawer_of_the_cabinet_and_close_it_light_31.mp4',
  },
  {
    id: 'plus-background',
    label: 'Background texture',
    task: 'Open the middle drawer of the cabinet',
    source: 'libero-plus/background_textures/success/libero_goal__open_the_middle_drawer_of_the_cabinet_table_15.mp4',
  },
  {
    id: 'plus-noise',
    label: 'Sensor noise',
    task: 'Pick up the book and place it in the back compartment of the caddy',
    source: 'libero-plus/sensor_noise/success/libero_10__STUDY_SCENE1_pick_up_the_book_and_place_it_in_the_back_compartment_of_the_caddy_view_0_0_100_0_0_initstate_0_noise_12.mp4',
  },
  {
    id: 'plus-layout',
    label: 'Object layout',
    task: 'Put both moka pots on the stove',
    source: 'libero-plus/objects_layout/success/libero_10__KITCHEN_SCENE8_put_both_moka_pots_on_the_stove_add_29.mp4',
  },
] satisfies Rollout[];

/** Failed episodes under four of the perturbations. Each runs to the step limit. */
export const liberoPlusFailures = [
  {
    id: 'plus-camera-failure',
    label: 'Camera viewpoint',
    task: 'Pick up the ketchup and place it in the basket',
    source: 'libero-plus/camera_viewpoints/failure/libero_object__pick_up_the_ketchup_and_place_it_in_the_basket_view_0_0_141_0_0_initstate_0.mp4',
  },
  {
    id: 'plus-robot-failure',
    label: 'Robot initial state',
    task: 'Pick up the black bowl in the top drawer of the wooden cabinet and place it on the plate',
    source: 'libero-plus/robot_initial_states/failure/libero_spatial__pick_up_the_black_bowl_in_the_top_drawer_of_the_wooden_cabinet_and_place_it_on_the_plate_view_0_0_100_0_0_initstate_315.mp4',
  },
  {
    id: 'plus-language-failure',
    label: 'Language instruction',
    task: 'Put the bowl on top of the cabinet',
    source: 'libero-plus/language_instructions/failure/libero_goal__put_the_bowl_on_top_of_the_cabinet_language_20_view_0_0_100_0_0_initstate_0.mp4',
  },
  {
    id: 'plus-noise-failure',
    label: 'Sensor noise',
    task: 'Put both moka pots on the stove',
    source: 'libero-plus/sensor_noise/failure/libero_10__KITCHEN_SCENE8_put_both_moka_pots_on_the_stove_view_0_0_100_0_0_initstate_0_noise_29.mp4',
  },
] satisfies Rollout[];
