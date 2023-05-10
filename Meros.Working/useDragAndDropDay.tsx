import { WorkLogEntity } from "./Agile360.Working";
import { Rule } from "@extensions/Signum.Chart/D3Scripts/Components/Rule";
import * as React from 'react'
import { DateTime, Duration } from 'luxon'

type MouseMoveCursor = "n-resize" | "s-resize";

interface NewDrag {
  mode: "new";
  clientY: number;
  initialHour: number;
}

interface CreatingDrag {
  mode: "creating";
  initialHour: number;
}

interface ModifyDrag {
  mode: "modify";
  cursor: MouseMoveCursor;
}

export function useDayDragAndDrop(p: {
  log: WorkLogEntity,
  xRule: Rule<"content">,
  yRule: Rule<"content">,
  forceUpdate: () => void,
  isReadonly: boolean,
  yTime: (timeSpan: string) => number,
  yInverse: (posY: number) => number /*hours*/
}): {
  fixDurationFlipHours(time1: number, time2: number): void;
  handlePointerDown(e: React.PointerEvent<SVGGElement>): void;
  handlePointerMove(e: React.PointerEvent<SVGGElement>): void;
  handlePointerUp(e: React.PointerEvent<SVGGElement>): void;

  handleTouchMove(e: TouchEvent): void;
  isDragging: boolean;
  toHour(e: React.PointerEvent | React.MouseEvent): number;
} {

  var isDragging = React.useRef<NewDrag | CreatingDrag | ModifyDrag | null>(null);

  const log = p.log;

  function fixDurationFlipHours(hour1: number, hour2: number) {

    var [startTime, endTime] = hour1 > hour2 ?
      [hoursToTime(hour2), hoursToTime(hour1)] :
      [hoursToTime(hour1), hoursToTime(hour2)];

    fixDuration(startTime, endTime);
  }

  function hoursToTime(hours: number): string {
    return Duration.fromObject({ hours: Math.floor(hours * 4) / 4 }).toISOTime();
  }

  function fixDuration(startTime: string, endTime: string) {

    if (startTime == endTime)
      return;

    if (Duration.fromISOTime(endTime).as("hours") - Duration.fromISOTime(startTime).as("hours") < 0.25)
      return;

    if (startTime != log.startTime || endTime != log.endTime) {
      log.startTime = startTime;
      log.endTime = endTime;
      log.durationMinutes = (log.startTime == null || log.endTime == null) ? null! :
        Duration.fromISOTime(log.endTime).minus(Duration.fromISOTime(log.startTime)).as("minute");
      log.modified = true;
      if (log.error) {
        delete log.error["startTime"];
        delete log.error["endTime"];
        delete log.error["duration"];
      }
      p.forceUpdate();
    }
  }

  function getCursor(e: React.PointerEvent<SVGGElement>): MouseMoveCursor | null {

    var rec = e.currentTarget.getBoundingClientRect();
    var currX = e.clientX - rec.x;

    if (p.xRule.start("content") <= currX && currX <= p.xRule.end("content")) {

      var currY = e.clientY - rec.y - p.yRule.start('content');

      if (log.startTime == null || log.endTime == null)
        return null;

      var startY = p.yTime(log.startTime);
      var endY = p.yTime(log.endTime);

      var startDis = Math.abs(startY - currY);
      var endDis = Math.abs(endY - currY);

      var dis = Math.min(startDis, endDis);
      if (p.xRule.middle("content") - 16 <= currX && currX <= p.xRule.middle("content") + 16) {

        if (endY < currY && currY < endY + 32) {
          return "s-resize";
        }

        if (startY - 32 < currY && currY < startY) {
          return "n-resize";
        }
      }

      if (dis < 5) {
        return startDis == dis ? "n-resize" : "s-resize";
      }

    }
    return null;
  }


  function handlePointerDown(e: React.PointerEvent<SVGGElement>) {

    var x = e.clientX - e.currentTarget.getBoundingClientRect().x;

    if (!(p.xRule.start("content") <= x && x < p.xRule.end('content')))
      return;

    if (!e.isDefaultPrevented() && e.button == 0 && !p.isReadonly) {

      if (!log.startTime) {
        e.preventDefault();
        isDragging.current = { mode: "new", initialHour: toHour(e), clientY: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
      else if (log.startTime && log.endTime) {

        var cursor = getCursor(e);
        if (cursor) {
          e.preventDefault();
          isDragging.current = { mode: "modify", cursor: cursor };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }
    }
  }

  function handlePointerMove(e: React.PointerEvent<SVGGElement>) {
    e.preventDefault();
    if (!p.isReadonly) {

      var drag = isDragging.current;

      if (drag) {
        if (drag.mode == "new") {
          if (Math.abs(drag.clientY - e.clientY) > 15) {
            isDragging.current = { mode: "creating", initialHour: drag.initialHour };
            var newHour = toHour(e);
            fixDurationFlipHours(drag.initialHour, newHour);
          }
        }
        else if (drag.mode == "creating") {
          var newHour = toHour(e);
          fixDurationFlipHours(drag.initialHour, newHour);
        } else if (drag.mode == "modify") {
          var newTime = hoursToTime(toHour(e));
          if (drag.cursor == "n-resize")
            fixDuration(newTime, log.endTime);
          else if (drag.cursor == "s-resize")
            fixDuration(log.startTime, newTime);
        }
      }
      else {
        var cursor = getCursor(e);
        var parent = (e.target as SVGElement).closest(".current-work-hour, .current-billable-work-hour") as (SVGGElement | null);

        e.currentTarget.style.cursor = cursor ?? "";
        if (parent)
          parent.style.cursor = cursor ?? "";
      }
    }
  }

  function handlePointerUp(e: React.PointerEvent<SVGGElement>) {
    if (e.button == 0 && !p.isReadonly) {

      var drag = isDragging.current;
      if (drag) {
        if (drag.mode == "creating") {
          e.preventDefault();
          var newHour = toHour(e);
          fixDurationFlipHours(drag.initialHour, newHour);
        }
        else if (drag.mode == "modify") {
          e.preventDefault();
          var newTime = hoursToTime(toHour(e));
          if (drag.cursor == "n-resize")
            fixDuration(newTime, log.endTime);
          else if (drag.cursor == "s-resize")
            fixDuration(log.startTime, newTime);
        }

        isDragging.current = null;
        e.currentTarget.releasePointerCapture(e.pointerId);
        p.forceUpdate();
      }
    }
  }

  function toHour(e: React.PointerEvent | React.MouseEvent) {
    var y = e.clientY - e.currentTarget.getBoundingClientRect().y;
    var yClean = y - p.yRule.start("content");
    var hour = p.yInverse(yClean);

    return Math.max(0, Math.min(hour, 24));
  }

  function handleTouchMove(e: TouchEvent) {
    if (isDragging.current)
      e.preventDefault();
  }

  return ({
    fixDurationFlipHours,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleTouchMove,
    toHour,
    isDragging: isDragging.current != null,
  });
}
