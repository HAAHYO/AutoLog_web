interface Props {
  width?: string;
  height?: string;
}

export function Skeleton({ width = '100%', height = '1rem' }: Props) {
  return <span className="ui-skeleton" style={{ width, height }} aria-hidden="true" />;
}
