import * as React from 'react'
import { Dropdown } from 'react-bootstrap';
import { BoardMessage, TaskEntity, TaskPoolFilterModel } from '../Meros.Tasks';
import { tryGetTypeInfos } from '@framework/Reflection';


export interface CreatedFromSelectorProps {
  model: TaskPoolFilterModel;
  onChange: () => void;
}

export function CreatedFromSelector({ model, onChange }: CreatedFromSelectorProps): React.JSX.Element {

  const [isOpen, setIsOpen] = React.useState(false);

  const tr = TaskEntity.tryPropertyRoute(t => t.createdFrom)?.typeReference();
  const types = tr ? tryGetTypeInfos(tr).notNull() : [];

  return (
    <Dropdown className='' onToggle={() => setIsOpen(!isOpen)} show={isOpen}>
      <Dropdown.Toggle style={{ padding: '2px 10px 2px 4px' }} id="createdFrom" variant="tertiary">
        <small> {model?.type ? types?.single(t => t.name == model.type).nicePluralName : BoardMessage.AllTypes.niceToString()}</small>
      </Dropdown.Toggle>
      <Dropdown.Menu>
        <Dropdown.Item onClick={e => {
          e.stopPropagation();
          model.type = null;
          onChange();
        }}>{BoardMessage.AllTypes.niceToString()}</Dropdown.Item>
        {types && types.map(type => <Dropdown.Item key={type.name} onClick={e => {
          e.stopPropagation();
          model.type = type.name;
          onChange();
        }}>
          <span>{type.nicePluralName}</span></Dropdown.Item>)}
      </Dropdown.Menu>
    </Dropdown>
  );
}
/*
    <div className="d-flex">
      <LinkButton title="Type" onClick={handleOnOpen} ref={aRef}>
      </LinkButton>
      {contextMenu &&
        <ContextMenu position={contextMenu!} onHide={handleOnHide}>
        </ContextMenu>
      }
    </div>
*/
