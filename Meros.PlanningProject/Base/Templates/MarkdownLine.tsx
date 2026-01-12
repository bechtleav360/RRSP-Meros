import * as React from 'react'
import { TypeContext } from '@framework/TypeContext';
import { ErrorBoundary } from '@framework/Components';
import { classes } from '@framework/Globals';
import Markdown, { Options } from 'react-markdown';
import { TextAreaLineProps } from '../../../../Framework/Signum/React/Lines/TextAreaLine';
import { AutoLine } from '../../../../Framework/Signum/React/Lines/AutoLine';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { LinkButton } from '../../../../Framework/Signum/React/Basics/LinkButton';
import { PlanningRoleMessage } from '../Meros.PlanningProject.Base';

export interface MarkdownLineProps extends TextAreaLineProps {
  markdownOption?: Options;
}

export default function MarkdownLine({ ctx, markdownOption, readOnly, ...p }: MarkdownLineProps): React.JSX.Element {
  const [preview, setPreview] = React.useState(false);

  return (
    <ErrorBoundary>
      <div>
        <label>{ctx.niceName()}
          <LinkButton className='ms-1' title={!preview ? PlanningRoleMessage._0IsCurrentlyEditable?.niceToString(ctx.niceName()) : PlanningRoleMessage._0IsCurrentlyViewableOnly?.niceToString(ctx.niceName())}
            onClick={e => {
              setPreview(a => !a);
            }}>
            <FontAwesomeIcon aria-hidden={true} icon={preview ? "edit" : "eye"} />
          </LinkButton>
        </label>
        {preview ? <div className='form-control form-control-sm'><Markdown>{ctx.value}</Markdown></div> : <AutoLine ctx={ctx.subCtx({ formGroupStyle: 'None' })} />}
      </div>
    </ErrorBoundary>
  );
}
