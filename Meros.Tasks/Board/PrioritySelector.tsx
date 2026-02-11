import * as React from 'react'
import ReactDOM from 'react-dom';
import { JavascriptMessage, Lite, SearchMessage } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Color } from '@framework/Basics/Color';
import ContextMenu, { ContextMenuPosition, getPositionElement } from '@framework/SearchControl/ContextMenu';
import { Dropdown } from 'react-bootstrap';
import { BoardMessage, TaskEntity, TaskPriority } from '../Meros.Tasks';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { LinkButton } from '@framework/Basics/LinkButton';


export interface PrioritySelectorProps {
  onOpen?: () => void;
  priority: TaskPriority | null | undefined;
  onChange: (prio: TaskPriority | null) => void;
}

export function PrioritySelector({ priority, onChange, onOpen }: PrioritySelectorProps): React.JSX.Element {

  const [contextMenu, setContextMenu] = React.useState<ContextMenuPosition | undefined>(undefined);

  function handleOnOpen(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    e.stopPropagation();
    onOpen && onOpen();
    if (contextMenu)
      setContextMenu(undefined);
    else
      setContextMenu(getPositionElement(e.currentTarget, true));
  }

  function handleOnHide() {
    setContextMenu(undefined)
  }

  var aRef = React.useRef<HTMLAnchorElement>(null);

  return (
    <div>
      <LinkButton onClick={handleOnOpen} className="prio-button" ref={aRef} title={TaskEntity.nicePropertyName(a => a.priority)}>
        {priority == null ? <FontAwesomeIcon aria-hidden={true} icon={"circle"} className="prio-icon" /> : <PrioIcon prio={priority} />}
      </LinkButton>
      {contextMenu &&
        ReactDOM.createPortal(
        <ContextMenu position={contextMenu!} onHide={handleOnHide} alignRight itemsCount={TaskPriority.values().length} className="meros-board">
          <Dropdown.Item onClick={e => { e.stopPropagation(); onChange(null); handleOnHide(); }}>
            <FontAwesomeIcon aria-hidden={true} icon={"circle"} className="prio-icon prio-icon-none" /> {BoardMessage.None.niceToString()}
          </Dropdown.Item>
          {TaskPriority.values().clone().reverse().map(u => <Dropdown.Item key={u} onClick={e => { e.stopPropagation(); onChange(u); handleOnHide(); }}><PrioIcon prio={u} /> {TaskPriority.niceToString(u)}</Dropdown.Item>)}
        </ContextMenu>,
          document.body)
      }
    </div>
  );
}

export function PrioIcon(p: { prio: TaskPriority }): React.JSX.Element {
  var color = prioColor(p.prio);
  return (
    <FontAwesomeIcon aria-hidden={true} className="prio-icon" style={{ color: color }} icon={prioIcon(p.prio)} title={TaskPriority.niceToString(p.prio)} />
  );
}

function prioColor(prio: TaskPriority): string {
  switch (prio) {
    case "Highest": return "#E74C3C";
    case "High": return "#D35400";
    case "Medium": return "#F1C40F";
    case "Low": return "#3498DB";
    case "Lowest": return "#2980B9";
  }
}

function prioIcon(prio: TaskPriority): IconProp {
  switch (prio) {
    case "Highest": return "angle-double-up";
    case "High": return "angle-up";
    case "Medium": return "equals";
    case "Low": return "angle-down";
    case "Lowest": return "angle-double-down";
  }
}
