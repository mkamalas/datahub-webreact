import React, { ReactElement } from 'react';
import { Row, Col, Collapse, Image } from 'antd';
import { CaretDownOutlined, CaretRightOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import lockOpen from '../../../images/lockopen.svg';
import lockClosed from '../../../images/lockclosed.svg';

const LogoImage = styled(Image)`
    display: inline-block;
    padding-bottom: 2px;
    margin-left: 5px;
    margin: 0;
`;

LogoImage.defaultProps = {
    preview: false,
};

interface DefaultProps {
    isEditable?: boolean;
}

interface CustomAccordianTitleProps {
    title: string;
    isPublished: boolean;
    content?: ReactElement;
    isProductVersionEnabled?: boolean;
}

interface CustomAccordianTitleFinalProps extends CustomAccordianTitleProps, DefaultProps {}

const defaultProps: DefaultProps = {
    isEditable: true,
};

const CustomAccordianTitle = (props: CustomAccordianTitleFinalProps) => {
    const { title, content, isPublished, isProductVersionEnabled, isEditable } = props;

    const { Panel } = Collapse;
    return content ? (
        <Row>
            <Col>
                <Collapse
                    className="collapse-control"
                    ghost
                    expandIconPosition="right"
                    expandIcon={({ isActive }) =>
                        isActive ? (
                            <CaretDownOutlined style={{ color: '#31629B', right: '2px' }} />
                        ) : (
                            <CaretRightOutlined style={{ color: '#31629B', right: '2px' }} />
                        )
                    }
                >
                    <Panel
                        header={
                            <span style={{ display: 'flex', gap: '16.1px' }}>
                                <div
                                    className="accordianTitle"
                                    style={{
                                        fontWeight: 'bold',
                                        color: 'black',
                                        fontSize: '15px',
                                        lineHeight: '16.1px',
                                    }}
                                >
                                    {title}
                                    {(isProductVersionEnabled ? !isEditable : !isEditable && !isPublished) && (
                                        <>
                                            {' '}
                                            <LogoImage src={lockOpen} style={{ height: '18px', width: '18px' }} />
                                        </>
                                    )}
                                    {!isProductVersionEnabled && !isEditable && isPublished && (
                                        <>
                                            {' '}
                                            <LogoImage src={lockClosed} style={{ height: '18px', width: '18px' }} />
                                        </>
                                    )}
                                </div>{' '}
                                <div
                                    className="more-info-text"
                                    style={{
                                        fontSize: '14px',
                                        lineHeight: '16.1px',
                                        fontWeight: 400,
                                        color: '#31629b',
                                        display: 'inline-flex',
                                    }}
                                >
                                    More info{' '}
                                </div>
                            </span>
                        }
                        key="1"
                        style={{
                            border: '0',
                            borderLeft: '#66747 solid 2px',
                            // paddingLeft: '10px',
                        }}
                    >
                        <p className="tooltip-discr" style={{ fontSize: '14px' }}>
                            {' '}
                            {content}{' '}
                        </p>
                    </Panel>
                </Collapse>
            </Col>
        </Row>
    ) : (
        <div
            className="accordianTitle"
            style={{ fontWeight: 'bold', color: 'black', fontSize: '15px', lineHeight: '16.1px' }}
        >
            {title}
        </div>
    );
};
CustomAccordianTitle.defaultProps = defaultProps;
export default CustomAccordianTitle;
