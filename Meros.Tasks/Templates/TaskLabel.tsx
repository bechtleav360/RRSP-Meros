import * as React from 'react'
import { TaskLabelEntity, TaskLabelMessage, DomainTaskMixin, TaskEntity } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine, EntityCombo, CheckboxLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { useForceUpdate } from '@framework/Hooks';
import '../Board/board.css'
import { Color } from '@framework/Basics/Color';
import { TasksClient } from '../TasksClient';
import { is, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';

export default function TaskLabel(p: { ctx: TypeContext<TaskLabelEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  var isIteration = ctx.value.type?.kind == "Iteration";
  var projectLabelTypes = Finder.useInDBList(ctx.value.domain, ProjectEntity.token(p => p.entity).mixin(DomainTaskMixin).append(p => p.labelTypes).element(), [ctx.value.domain]);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(b => b.domain)} readOnly={!ctx.value.isNew} />
        </div>
        <div className="col-sm-6">
          <EntityCombo ctx={ctx.subCtx(b => b.type)} onChange={forceUpdate}
            helpText={
             ctx.value.type && projectLabelTypes &&
                  !projectLabelTypes.some(l => is(l, toLite(ctx.value.type))) ? <span className="text-warning">{TaskLabelMessage.WarningNoDropDownFor0InTheTaskBoardCheckProjectConfiguration.niceToString(ctx.value.type.toStr)}</span> : 
              <span>{TaskLabelMessage.SettingTheTypeGroupsLabelsTogetherInADropDownList.niceToString()}</span>}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.name)} onChange={() => forceUpdate()} />
        </div>
        <div className="col-sm-6 pt-4">
          <CheckboxLine ctx={ctx.subCtx(b => b.forPlanning)} inlineCheckbox />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(t => t.color, { labelColumns: 4 })} onChange={() => forceUpdate()} />
        </div>
        <div className="col-sm-2">
          <ul className="task-tags mt-4">
            <li className="task-tag" style={{ backgroundColor: ctx.value.color || TasksClient.defaultGray, color: getContrastingTextColor(ctx.value.color ?? "#f8f9fa") }} title={ctx.value.name}>{(ctx.value.name || "").etc(20)}</li>
          </ul>
        </div>
        <div className="col-sm-3">
          {isIteration && <AutoLine ctx={ctx.subCtx(b => b.sprintStart)} />}
        </div>
        <div className="col-sm-3">
          {isIteration && <AutoLine ctx={ctx.subCtx(b => b.sprintEnd)} />}
        </div>
      </div>

      {!ctx.value.isNew &&
        <div className="row">
        <div className="col-sm-6">
          <SearchValueLine ctx={ctx} findOptions={{
              queryName: TaskEntity,
              filterOptions: [{ token: TaskEntity.token(a => a.entity.labels).any(), value: ctx.value }]
            }} />
          </div>
        </div>
      }
    </div>
  );
}
 /**
  * Bestimmt die beste Textfarbe (Weiß oder Schwarz) für eine gegebene HEX-Hintergrundfarbe 
  * basierend auf dem WCAG 2.x Kontrastverhältnis.
  *
  * @param hexColor Die Hintergrundfarbe im HEX-Format.
  * @returns Die kontrastreichere Textfarbe ('#fff' oder '#000').
  */
   export function getContrastingTextColor(hexColor: string): '#fff' | '#000' {

  /**
   * Konvertiert einen sRGB-Farbwert (0-255) in eine lineare RGB-Komponente (0-1).
   * @param srgb Die 8-Bit-Farbkomponente (0-255).
   * @returns Die lineare RGB-Komponente.
   */
  const toLinearRgb = (srgb: number): number => {
    const srgbNorm = srgb / 255;
    return srgbNorm <= 0.04045 ? srgbNorm / 12.9 : Math.pow((srgbNorm + 0.055) / 1.055, 2.4);
  };

  /**
   * Berechnet die relative Luminanz (Helligkeit) nach WCAG 2.x für eine RGB-Farbe.
   * @param r Rot-Wert (0-255).
   * @param g Grün-Wert (0-255).
   * @param b Blau-Wert (0-255).
   * @returns Relative Luminanz (0-1).
   */
  const getRelativeLuminance = (r: number, g: number, b: number): number => {
    const R = toLinearRgb(r);
    const G = toLinearRgb(g);
    const B = toLinearRgb(b);

    // Luminanz-Formel L = 0.2126 * R + 0.7152 * G + 0.0722 * B
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
  };

  /**
   * Berechnet das WCAG-Kontrastverhältnis zwischen zwei Luminanzen.
   * @param l1 Luminanz der ersten Farbe.
   * @param l2 Luminanz der zweiten Farbe.
   * @returns Kontrastverhältnis (1 bis 21).
   */
  const getContrastRatio = (l1: number, l2: number): number => {
    const L1 = Math.max(l1, l2); // Die hellere Farbe
    const L2 = Math.min(l1, l2); // Die dunklere Farbe
    // Formel: (L1 + 0.05) / (L2 + 0.05)
    return (L1 + 0.05) / (L2 + 0.05);
  };

  // luminance of background
  const backgroundLuminance = getRelativeLuminance(parseInt(hexColor.slice(1, 3), 16), parseInt(hexColor.slice(3, 5), 16), parseInt(hexColor.slice(5, 7), 16));

  return getContrastRatio(backgroundLuminance, 1) >= getContrastRatio(backgroundLuminance, 0) ? '#fff' : '#000';
}
