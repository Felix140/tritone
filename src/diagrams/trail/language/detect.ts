import { opens } from '../../../shared/opens'

/** True for the text of a trail: the first line that is not blank or a comment starts with the keyword. */
export const isTrail = (text: string) => opens(text, 'trail')
