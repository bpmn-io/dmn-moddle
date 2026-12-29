const fs = require('node:fs');

const {
  findProperty,
  findType,
  fixSequence,
  parseXML,
  removeProperty,
  removeWhitespace
} = require('./helper.cjs');

module.exports = async function(results) {
  const { elementsByType } = results;

  let model = elementsByType[ 'uml:Package' ][ 0 ];

  // remove associations
  model.associations = [];

  // remove DC and DI
  model.types = model.types.filter(({ name }) => {
    return name && !name.includes(':');
  });

  model.enumerations = model.enumerations.filter(({ name }) => {
    return name && !name.includes(':');
  });

  // fix super class of DMNStyle
  findType('DMNStyle', model).superClass = [ 'di:Style' ];

  // reverse order of DMNEdge superclasses
  findType('DMNEdge', model).superClass.reverse();

  // fix DMNLabel
  const text = findProperty('DMNLabel#text', model);

  delete text.isAttr;

  text.type = 'Text';

  model.types.push({
    name: 'Text',
    properties: [ {
      name: 'text',
      isBody: true,
      type: 'String'
    } ]
  });

  removeProperty('DMNStyle#id', model);

  // Local styles occupy the di:Style slot before bounds or waypoints.
  // Shared styles are ID references to styles on DMNDI.
  for (const type of [ 'DMNDiagram', 'DMNDiagramElement' ]) {
    const localStyle = findProperty(`${ type }#localStyle`, model);
    const sharedStyle = findProperty(`${ type }#sharedStyle`, model);

    delete localStyle.isVirtual;
    localStyle.redefines = 'di:DiagramElement#style';

    delete sharedStyle.isVirtual;
    sharedStyle.isAttr = true;
    sharedStyle.redefines = 'di:DiagramElement#sharedStyle';
  }

  // The three color elements have distinct XML names but share dc:Color.
  for (const name of [ 'fillColor', 'strokeColor', 'fontColor' ]) {
    const color = findProperty(`DMNStyle#${ name }`, model);
    const type = name[0].toUpperCase() + name.slice(1);

    delete color.isAttr;
    color.type = type;
    model.types.push({ name: type, superClass: [ 'dc:Color' ] });
  }

  // fix dmndi:DMNDiagram#dmnElementRef and dmndi:DMNDiagramElement#dmnElementRef type prefix
  findProperty('DMNDiagram#dmnElementRef', model).type = 'dmn:DMNElement';
  findProperty('DMNDiagramElement#dmnElementRef', model).type = 'dmn:DMNElement';

  // add dmndi:Size and change dmndi:DMNDiagram#size type to that
  model.types.push({
    name: 'Size',
    superClass: [
      'dc:Dimension'
    ]
  });
  findProperty('DMNDiagram#size', model).type = 'Size';

  model = removeWhitespace(model);

  const file = fs.readFileSync('resources/dmn/xsd/DMNDI13.xsd', 'utf8');

  const xsd = await parseXML(file);

  model = fixSequence(model, xsd);

  // set uri
  model.uri = xsd.elementsByTagName[ 'xsd:schema' ][ 0 ].targetNamespace;

  return model;
};
