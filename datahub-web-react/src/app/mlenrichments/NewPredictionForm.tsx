import React, {useMemo, useState} from "react";
import { Form, Input, message, Radio, Space, Tabs } from "antd";
import {useHistory} from "react-router";
import { DatasetSelectModal } from '../dataforge/components/DatasetSelectModal';
import {DatasetTableRepMLEnrichments} from "./components/DatasetTableViewMLEnrichments";
import CustomAccordianTitle from "../dataforge/components/CustomAccordianTitle";
import { MlModelComponent } from "./components/MlModelComponent";
import { QuestionIconToolTip } from "./components/QuestionIconToolTip";
import './MLEnrichmentsPage.less'
import {useUpdateMlEnrichmentsRunMutation} from "../../graphql/mlEnrichments.generated";
import {MlEnrichmentsRunJobStatus, MetadataProposalInput, ProposalStatus} from "../../types.generated";
import {useGetAuthenticatedUser} from '../useGetAuthenticatedUser';
import { useFieldEditor, PredictionContext } from "./shared";
import { StyledMlModal } from './components/StyledMlModal';
import { NewStyledButton } from '../shared/styleUtils';


export interface NewPrediction{
    predictionName?: string;
    datasets?: string[];
    mlModel?: string;
    predictionAttribute?: string;
}


export enum PredictionAttributes {
    dataset_business_name = 'Dataset business name',
    field_business_name = 'Field business name',
    field_direct_identifiers = 'Field Direct Identifiers',
    business_name = 'Business name',
    description = 'Description',
    glossary_term = 'Glossary Term',
}
export const predictionAttributeMapping = {
    [PredictionAttributes.dataset_business_name]: 'DATASET_BUSINESS_NAME',
    [PredictionAttributes.field_business_name]: 'FIELD_BUSINESS_NAME',
    // ToDo: Uncomment after end to end functionality completed
    [PredictionAttributes.field_direct_identifiers]: 'FIELD_DIRECT_IDENTIFIERS',
    [PredictionAttributes.business_name]: 'BUSINESS_NAME',
    [PredictionAttributes.description]: 'DESCRIPTION',
    [PredictionAttributes.glossary_term]: 'GLOSSARY_TERM',
};
export type UpdateChanges = (newChanges: Partial<NewPrediction>) => void;

export type ResetRootField = <K extends keyof NewPrediction>(field: K) => void;

export type UpdateRootField = <K extends keyof NewPrediction>(field: K, newVal: NewPrediction[K]) => void;

const formInputRules = {
    predictionName:[
        {
            pattern: /^[a-zA-Z0-9- ]+$/,
            message: 'Name cannot contain special characters',
        },
        {
            max: 50,
            message: 'Name cannot exceed 30 characters',
        }
    ],
    predictionAttribute: [
        {
            required: true,
            message: 'Prediction Attribute required',
        },
    ],
    datasets: [
        {
            required: true,
            message: 'Dataset must be selected',
        },
    ],
    mlModel: [
        {
            required: true,
            message: 'ML Model is required',
        },
    ],
};
type props = {
    submitPrediction: boolean;
    setSubmitPrediction: (submitPrediction: boolean) => void;
}

export const NewPredictionForm = ({submitPrediction, setSubmitPrediction}:props): JSX.Element => {
    const [form] = Form.useForm();
    const [modalVisible, setModalVisible] = useState(false);
    const [visible, setVisible] = useState(false);
    const [datasetsCount, setDatasetsCount] = useState(0);
    const user = useGetAuthenticatedUser();
    const [updatePredictions] = useUpdateMlEnrichmentsRunMutation();
    const editors = {
        predictionName: useFieldEditor('predictionName'),
        datasets: useFieldEditor('datasets'),
        mlModel: useFieldEditor('mlModel'),
        predictionAttribute: useFieldEditor('predictionAttribute'),
    };
    const setDatasetTableRecords = (records: string[]) => {
        editors.datasets.updateField(records);
    }
    const updateMLPredictions = async (values, metadataProposalsInput) => {
        await updatePredictions({
            variables: {
                urn: '',
                input: {
                    proposalName: values.predictionName || '',
                    mlEnrichmentsRunJobStatus: MlEnrichmentsRunJobStatus.Initiated,
                    modelUrn: JSON.parse(values.mlModel).urn,
                    requestor: user?.corpUser?.urn,
                    metadataProposals: metadataProposalsInput,
                    proposalRequestId: ' - ',
                    proposalAttributeType: predictionAttributeMapping[values.predictionAttribute],
                }
            }
        });
    }
    submitPrediction ? form.submit() : null;
    const onSubmit = (values) => {
        setSubmitPrediction(false);
        setVisible(true);
        setDatasetsCount(values?.datasets.length);
        const metadataProposals = [] as MetadataProposalInput[]
        values.datasets.forEach(value => {
            const metadataProposal = {
                entityUrn: JSON.parse(value).urn,
                proposalStatus: ProposalStatus.PredictionInProcess,
                proposalValue: '',
            }
            metadataProposals.push(metadataProposal);
        })
        try{
            updateMLPredictions(values, metadataProposals);
        }
        catch(e: any){
            message.destroy()
            message.error({ content: `Failed to submit prediction: \n ${e.message || ''}`, duration: 3 });
        }
    }
    

return (
    <>
        <div className="AdditionalFields">
            <Form
                form={form}
                layout="vertical"
                fields={[
                    { name: 'predictionName', value: editors.predictionName.current },
                    { name: 'datasets', value: editors.datasets.current },
                    { name: 'predictionAttribute', value: editors.predictionAttribute.current },
                    { name: 'mlModel', value: editors.mlModel.current },
                ]}
                onFieldsChange={(fields) => {
                    fields.forEach(({ name, value }) => {
                        editors[name as string].updateField(value);
                    });
                }}
                onFinish={onSubmit}
            >
                <div style={{ padding: '20px', fontFamily: "Enterprise Sans VF" }}>
                    <Form.Item
                        name="predictionName"
                        label={
                            <>
                                <CustomAccordianTitle
                                    title="1. Prediction Name"
                                    isEditable
                                    isPublished
                                />
                                 &nbsp; <span style={{color: 'gray'}}>(Optional)</span>
                            </>
                        }
                        rules={formInputRules.predictionName}
                    >
                        <Input size="large" className="prod-name-input" placeholder="Type here"/>
                    </Form.Item>
                    <Form.Item
                        name="predictionAttribute"
                        label={
                            <CustomAccordianTitle
                                title="2. Select Prediction Attribute"
                                isEditable
                                isPublished
                            />
                        }
                        rules={formInputRules.predictionAttribute}
                    >
                        <Radio.Group disabled={false}>
                            <Space direction="vertical">
                                {Object.values(PredictionAttributes)
                                    .filter((attr) => attr !== PredictionAttributes.description && attr !== PredictionAttributes.business_name && attr !== PredictionAttributes.glossary_term)
                                    .map((attr) => (
                                        <Radio
                                            key={Object.keys(PredictionAttributes).find((key) => PredictionAttributes[key] === attr)}
                                            value={attr}
                                        >
                                            {attr} {attr.includes('Direct Identifiers') ? <QuestionIconToolTip /> : null}
                                        </Radio>
                                    ))}
                            </Space>
                        </Radio.Group>
                    </Form.Item>
                    <Form.Item
                        name="mlModel"
                        required
                        label={
                            <CustomAccordianTitle
                                title="3. Select ML Model"
                                isEditable
                                isPublished
                            />
                        }
                        rules={formInputRules.mlModel}
                    >
                        <MlModelComponent disabled={false} predictionAttribute={editors.predictionAttribute.current}/>
                    </Form.Item>
                    <Form.Item
                        name="datasets"
                        label={<CustomAccordianTitle
                            title="4. Select Datasets"
                            isEditable
                            isPublished
                        />}
                        rules={formInputRules.datasets}
                        style={{ marginBottom: '-70px', height:'50px' }}
                   />
                    <div className="DatasetSelectModalStyle">
                        <DatasetSelectModal
                            isMLEnrichmentsFlow
                            isProductVersionEnabled={false}
                            disabled={false}
                            isPublished={false}
                            selectedDataSets={editors.datasets.current}
                            value=""
                            setModalVisible={setModalVisible}
                            modalVisible={modalVisible}
                            onSelectionUpdate={(newDataset: string[]) => {
                                editors.datasets.updateField([...newDataset]);
                                form.setFields([
                                    {
                                        name: 'datasets',
                                        errors: [''],
                                    },
                                ]);
                            }}
                        />
                    </div>
                    <DatasetTableRepMLEnrichments tableRecords={editors.datasets.current || []} setMLEnhancementRecords={setDatasetTableRecords}/>
                    <div style={{ display: 'flex', maxWidth: '900px', justifyContent: 'flex-end', paddingTop: '20px' }}>
                       <NewStyledButton isPrimary baseColor="#0066F5" htmlType="submit" id="ml-new-prediction-form-start-prediction">
                            Start Prediction
                        </NewStyledButton>
                    </div>
                </div>
                <StyledMlModal
                    actionType={editors.predictionAttribute.current === PredictionAttributes.dataset_business_name ? 'DatasetBusinessName' : 'FieldBusinessName'}
                    modalTitle={editors.predictionAttribute.current === PredictionAttributes.field_direct_identifiers ? 'Direct Identifiers prediction started!' : 'Business name prediction started!'}
                    modalMessage='Your request for prediction is submitted.<br><br> You will be notified once it is ready for your review'
                    modalVisible={visible}
                    setModalVisible={setVisible}
                    modalOkText='Ok'
                />
            </Form>
        </div>
    </>
);
}

export const NewPredictionFormPage = ({}): JSX.Element => {
    const [changes, setChanges] = useState<Partial<NewPrediction>>({});
    const history = useHistory();
    const [submitPrediction, setSubmitPrediction] = useState<boolean>(false);
    const predictionOriginal = useMemo<NewPrediction | undefined>(() => {
        return {
            predictionName: '',
            datasets: [],
            mlModel: '',
            predictionAttribute: '',
        };
    }, []);

    return(
        <div className="ml-enrichments-page">
            <PredictionContext.Provider
                value={{
                    original: predictionOriginal,
                    changes,
                    clearChanges: () => {
                        setChanges({});
                    },
                    updateRootField: (k, v) => {
                        const merged = { ...predictionOriginal, ...changes };
                        if (merged?.[k] !== v) {
                            setChanges({
                                ...changes,
                                [k]: v,
                            });
                        }
                    },
                    updateDataset: (newChanges) => {
                        setChanges({
                            ...changes,
                            ...newChanges,
                        });
                    },
                    resetRootField: (k) => {
                        const { ...newChanges } = changes;
                        delete newChanges[k];
                        setChanges(newChanges);
                    },
                }}
            >
            <Tabs
                type="line"
                tabBarExtraContent={{
                    left: (
                        <>
                            <h1 style={{ paddingLeft: '20px' }}>New Prediction Form</h1>
                        </>
                    ),
                    right: (
                        <div style={{ display: 'flex', gap: '15px', paddingRight: '20px', paddingBottom: '10px' }}>
                            <NewStyledButton
                                isPrimary={false}
                                baseColor="#0066F5"
                                onClick={() => {
                                    history.push('/data-forge/mlenrichments/predictions');
                                }}
                                id="ml-new-prediction-form-exit"
                            >
                                Exit Form
                            </NewStyledButton>
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                onClick={() => setSubmitPrediction(true)}
                                id="ml-new-prediction-form-start-prediction"
                            >
                                Start Prediction
                            </NewStyledButton>
                        </div>
                    ),
                }}
                style={{ paddingTop: '10px', paddingBottom: '10px' }}
            >
                <Tabs.TabPane
                    key="newPrediction"
                >
                    <NewPredictionForm submitPrediction={submitPrediction} setSubmitPrediction={setSubmitPrediction}/>
                </Tabs.TabPane> 
            </Tabs>
            </PredictionContext.Provider>
        </div>
    )
}