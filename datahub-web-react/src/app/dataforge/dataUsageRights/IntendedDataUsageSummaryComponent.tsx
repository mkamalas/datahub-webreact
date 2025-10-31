import React from 'react';
import { Col, Divider, Row } from 'antd';
import { Editor } from '../../entity/shared/tabs/Documentation/components/editor/Editor';


type CustomSummaryFormItemProps = {
    title: string;
    consolidatedValue: string;    
};
type CustomSummaryFormProps = {
    title: string;
};

function checkValidJson(value){
    try {
        JSON.parse(value);
        return true;
    } catch (e) {
        return false;
    }
}

const constructSectionJson = (jsonString, newUpdatedValue, title) => {
    // Update the section with the new content and return modified jsonString

    if(!checkValidJson(jsonString)){
        return "";
    }
    const newStr = JSON.parse(jsonString);
    newStr.sections[title] = newUpdatedValue;
    return JSON.stringify(newStr);
}
const extractSection = (jsonString, title) => {
    if(!checkValidJson(jsonString)){
        return "";
    }

    const newStr = JSON.parse(jsonString);
    return newStr.sections[title];
}


// change name
const CustomSummaryFormItem = (props: CustomSummaryFormItemProps) :JSX.Element => {

    return (
        <>
        {/* style={{ display: 'grid', gridTemplateColumns: '265px auto'}} */}
            <Row >
                <Col style={{fontWeight: 'bold' , fontFamily: 'Graphik UHG', fontSize: '16px'}} >
                    {props.title}
                </Col>
            </Row>
            <Row>
                <Col style={{fontWeight: 400}}>
                    <Editor content= {extractSection(props.consolidatedValue, props.title)} readOnly= {true} className='editor-styling'/>
                </Col>
            </Row>
            <Divider style={{margin: '8px 0'}}/>
        </>
    );

}

interface IntendedDataUsageSummaryComponentProps{
    itemProps: Array<CustomSummaryFormProps>,
    consolidatedValue: string; // Full json
}

export const IntendedDataUsageSummaryComponent = ({itemProps, consolidatedValue}: IntendedDataUsageSummaryComponentProps) =>{
    return (
        <>
            {itemProps.map((itemProp) => (
                <CustomSummaryFormItem 
                    title={itemProp.title} 
                    consolidatedValue={consolidatedValue}
                />
            ))}
        </>
    );

}
